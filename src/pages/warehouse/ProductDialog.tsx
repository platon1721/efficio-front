import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { productsApi } from '../../api/products';
import { BarcodeInput } from '../../components/products/BarcodeInput';
import { PackageEditor } from '../../components/products/PackageEditor';
import { newPackage, newVariant, packagesComplete, sameName, variantsComplete, type PackageLine, type VariantLine } from '../../components/products/packages';
import { RecipeEditor, type RecipeLine } from '../../components/products/RecipeEditor';
import { VariantEditor } from '../../components/products/VariantEditor';
import { SameProducts, type BarcodePlace } from '../../components/products/SameProducts';
import { PictureField } from '../../components/products/PictureField';
import { byId, typeTree } from '../../components/products/productRules';
import { FormDialog, formInput, formLabel } from '../../components/ui';
import type { Product, ProductType, SaveProductRequest, Unit } from '../../types/api';
import { formatAmount, parseAmount } from '../../utils/numbers';

interface Fields {
    name: string;
    typeId: string;
    unitId: string;
    content: string;
    contentUnitId: string;
    barcode: string;
    description: string;
    instructions: string;
    active: boolean;
    recipe: RecipeLine[];
    packages: PackageLine[];
    variants: VariantLine[];
}

function initialFields(product: Product | undefined, units: Unit[]): Fields {
    return {
        name: product?.name ?? '',
        typeId: product?.productTypeId ?? '',
        unitId: product?.unitId ?? units.find((u) => u.dimension === 'Count')?.id ?? units[0]?.id ?? '',
        content: product?.contentQuantity ? formatAmount(product.contentQuantity) : '',
        contentUnitId: product?.contentUnitId ?? units.find((u) => u.symbol === 'cl')?.id ?? units.find((u) => u.dimension !== 'Count')?.id ?? '',
        barcode: product?.barcode ?? '',
        description: product?.description ?? '',
        instructions: product?.instructions ?? '',
        active: product?.isActive ?? true,
        recipe: product?.components.map((c) => ({ productId: c.productId, amount: formatAmount(c.quantity), unitId: c.unitId })) ?? [],
        packages: product?.packages.filter((p) => !p.isVariant).map((p) => ({ key: p.name, name: p.name, amount: formatAmount(p.quantity), barcode: p.barcode ?? '' })) ?? [],
        variants: product?.packages.filter((p) => p.isVariant).map((p) => ({
            key: p.name, name: p.name, savedName: p.name, size: p.contentQuantity ? formatAmount(p.contentQuantity) : '', countSeparately: p.countSeparately, barcode: p.barcode ?? '', imageVersion: p.imageVersion,
        })) ?? [],
    };
}

/** Puts a scanned barcode on the product, or on a new variant or package of it. */
function withBarcode(fields: Fields, barcode?: string, place: BarcodePlace = 'own'): Fields {
    if (!barcode) return fields;
    if (place === 'own') return { ...fields, barcode };
    if (place === 'variant') return { ...fields, variants: [...fields.variants, { ...newVariant(), barcode }] };
    const line = newPackage(fields.packages.some((p) => sameName(p.name, 'Case')) ? '' : 'Case');
    return { ...fields, packages: [...fields.packages, { ...line, barcode }] };
}

/** Add, edit or just look at a product: something bought, or made of others by a recipe. */
export function ProductDialog({ tenantId, kind, product, products, types, units, readOnly, barcode, place, onUse, onClose }: {
    tenantId: string;
    /** Something bought, or made of other products. */
    kind: 'products' | 'recipes';
    /** None for a new one. */
    product?: Product;
    products: Product[];
    types: ProductType[];
    units: Unit[];
    readOnly: boolean;
    /** Scanned, and not on any product yet. */
    barcode?: string;
    /** Where on the product it goes. */
    place?: BarcodePlace;
    /** Turns from a new product to one that is there already, with the barcode if there is one. */
    onUse?: (product: Product, barcode?: string, place?: BarcodePlace) => void;
    onClose: () => void;
}) {
    const made = kind === 'recipes';
    const queryClient = useQueryClient();
    const [initial] = useState(() => initialFields(product, units));
    const [f, setF] = useState(() => withBarcode(initial, barcode, place));
    const set = (part: Partial<Fields>) => setF((current) => ({ ...current, ...part }));
    /** A new picture, null to remove the current one, undefined to leave it. */
    const [picture, setPicture] = useState<Blob | null | undefined>();
    const [busy, setBusy] = useState(false);

    const countUnits = units.filter((u) => u.dimension === 'Count');
    const unit = byId(units).get(f.unitId);
    const counted = unit?.dimension === 'Count';
    const dirty = picture !== undefined || JSON.stringify(f) !== JSON.stringify(initial);

    const content = parseAmount(f.content);
    const contentWrong = !made && counted && f.content.trim() !== '' && content === null;
    // Only what is counted in pieces has variants.
    const variants = !made && counted ? f.variants : [];
    const packagesWrong = !made && (!packagesComplete(f.packages) || !variantsComplete(variants, f.packages));
    const recipeWrong = made && (f.recipe.length === 0 || f.recipe.some((l) => parseAmount(l.amount) === null || !l.unitId));

    const request = (): SaveProductRequest => {
        const holds = !made && counted && content !== null;
        return {
            name: f.name.trim(),
            description: f.description.trim() || null,
            instructions: f.instructions.trim() || null,
            productTypeId: f.typeId || null,
            unitId: f.unitId,
            contentQuantity: holds ? content : null,
            contentUnitId: holds ? f.contentUnitId : null,
            barcode: f.barcode.trim() || null,
            isActive: f.active,
            components: made ? f.recipe.map((l) => ({ productId: l.productId, quantity: parseAmount(l.amount)!, unitId: l.unitId })) : [],
            packages: made ? [] : [
                ...variants.map((v) => ({
                    name: v.name.trim(), quantity: 1, isVariant: true, countSeparately: v.countSeparately, contentQuantity: holds ? parseAmount(v.size) : null,
                    imageVersion: v.picture === null ? null : v.imageVersion, barcode: v.barcode.trim() || null,
                })),
                ...f.packages.map((p) => ({ name: p.name.trim(), quantity: parseAmount(p.amount)!, isVariant: false, countSeparately: false, barcode: p.barcode.trim() || null })),
            ],
        };
    };

    const refresh = () => queryClient.invalidateQueries({ queryKey: ['products', tenantId] });

    const save = async () => {
        setBusy(true);
        let saved: Product;
        try {
            saved = await productsApi.save(tenantId, product?.id, request());
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to save');
            setBusy(false);
            return;
        }
        // The product is saved by now; a picture that fails can be added again later.
        try {
            if (picture) await productsApi.setImage(tenantId, saved.id, picture);
            else if (picture === null && product?.imageVersion) await productsApi.removeImage(tenantId, saved.id);
            for (const v of variants) if (v.picture) await productsApi.setVariantImage(tenantId, saved.id, v.name.trim(), v.picture);
            toast.success('Saved');
        } catch (error) {
            toast.error(`${saved.name} is saved, but not its picture: ${getApiError(error).detail ?? 'try again'}`);
        }
        await refresh();
        onClose();
    };

    const remove = async () => {
        if (!product || !confirm(`Delete "${product.name}"?`)) return;
        setBusy(true);
        try {
            await productsApi.delete(tenantId, product.id);
            toast.success('Deleted');
            await refresh();
            onClose();
        } catch (error) {
            toast.error(getApiError(error).detail ?? 'Failed to delete');
            setBusy(false);
        }
    };

    return (
        <FormDialog
            wide
            title={product ? product.name : made ? 'New recipe' : 'New product'}
            dirty={dirty}
            canSave={dirty && !!f.name.trim() && !!f.unitId && !contentWrong && !packagesWrong && !recipeWrong}
            saving={busy}
            onSave={() => void save()}
            onClose={onClose}
            readOnly={readOnly}
            footer={product && !readOnly && (
                <button type="button" disabled={busy} onClick={() => void remove()} className="inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-50">
                    <Trash2 className="h-4 w-4" /> Delete
                </button>
            )}
        >
            <div className="flex flex-col gap-4 sm:flex-row">
                <PictureField tenantId={tenantId} product={product} picture={picture} onChange={setPicture} readOnly={readOnly} />
                <div className="min-w-0 flex-1 space-y-4">
                    <label className={formLabel}>
                        Name
                        <input autoFocus={!product} maxLength={128} value={f.name} onChange={(e) => set({ name: e.target.value })} className={formInput} placeholder={made ? 'e.g. Negroni' : 'e.g. Coca-Cola 0.33'} />
                    </label>
                    {!product && onUse && (
                        <SameProducts
                            name={f.name}
                            barcode={f.barcode.trim()}
                            products={products.filter((p) => p.components.length > 0 === made)}
                            onUse={(p, to) => onUse(p, f.barcode.trim() || undefined, to)}
                        />
                    )}
                    <label className={formLabel}>
                        Type
                        <select value={f.typeId} onChange={(e) => set({ typeId: e.target.value })} className={formInput}>
                            <option value="">No type</option>
                            {typeTree(types).map((n) => <option key={n.type.id} value={n.type.id}>{n.path}</option>)}
                        </select>
                    </label>
                </div>
            </div>

            <div className={`grid gap-4 sm:grid-cols-2 ${made && countUnits.length < 2 ? 'hidden' : ''}`}>
                <label className={formLabel}>
                    Counted in
                    <select value={f.unitId} onChange={(e) => set({ unitId: e.target.value })} className={formInput}>
                        {(made ? countUnits : units).map((u) => <option key={u.id} value={u.id}>{u.name} ({u.symbol})</option>)}
                    </select>
                </label>
                {!made && counted && (
                    <div>
                        <span className={formLabel}>Size of one {unit?.name.toLowerCase()} <span className="font-normal text-gray-400">(optional)</span></span>
                        <div className="mt-1 flex gap-2">
                            <input inputMode="decimal" aria-label="How much one holds" aria-invalid={contentWrong} value={f.content} onChange={(e) => set({ content: e.target.value })} placeholder="e.g. 33" className={`${formInput} mt-0! ${contentWrong ? 'border-red-400!' : ''}`} />
                            <select aria-label="Unit of what one holds" value={f.contentUnitId} onChange={(e) => set({ contentUnitId: e.target.value })} className={`${formInput} mt-0! w-28!`}>
                                {units.filter((u) => u.dimension !== 'Count').map((u) => <option key={u.id} value={u.id}>{u.symbol}</option>)}
                            </select>
                        </div>
                        <p className="mt-1 text-xs text-gray-500">How big one bottle or can is, e.g. 33 cl. It is still counted in {unit?.symbol}; the size is for recipes.</p>
                    </div>
                )}
            </div>

            {!made && counted && (
                <VariantEditor
                    tenantId={tenantId}
                    product={product}
                    lines={f.variants}
                    onChange={(variants) => set({ variants })}
                    size={content !== null ? { amount: f.content, unit: units.find((u) => u.id === f.contentUnitId)?.symbol ?? '' } : null}
                    readOnly={readOnly}
                />
            )}
            {!made && <PackageEditor lines={f.packages} onChange={(packages) => set({ packages })} unitSymbol={unit?.symbol ?? ''} />}
            {made && (
                <RecipeEditor lines={f.recipe} onChange={(recipe) => set({ recipe })} products={products} units={units} exclude={product?.id} productName={f.name} />
            )}

            {!made && (
                <div>
                    <label htmlFor="product-barcode" className={`${formLabel} mb-1`}>Barcode <span className="font-normal text-gray-400">(optional)</span></label>
                    <BarcodeInput id="product-barcode" value={f.barcode} onChange={(barcode) => set({ barcode })} placeholder="The number under the bars" />
                </div>
            )}
            <label className={formLabel}>
                Description <span className="font-normal text-gray-400">(optional)</span>
                <textarea rows={2} maxLength={1000} value={f.description} onChange={(e) => set({ description: e.target.value })} className={formInput} />
            </label>
            {made && (
                <label className={formLabel}>
                    How to make it <span className="font-normal text-gray-400">(optional)</span>
                    <textarea rows={4} maxLength={4000} value={f.instructions} onChange={(e) => set({ instructions: e.target.value })} className={formInput} />
                </label>
            )}
            {product && (
                <label className="flex items-start gap-2.5 text-sm text-gray-700">
                    <input type="checkbox" checked={f.active} onChange={(e) => set({ active: e.target.checked })} className="mt-0.5 h-4 w-4 accent-brand-600" />
                    <span>In use <span className="block text-xs text-gray-500">Switch off what you no longer have. It stays in recipes and old records.</span></span>
                </label>
            )}
        </FormDialog>
    );
}
