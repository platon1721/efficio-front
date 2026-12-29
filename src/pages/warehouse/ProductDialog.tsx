import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { ImagePlus, Package, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { getApiError } from '../../api/client';
import { productsApi } from '../../api/products';
import { PackageEditor } from '../../components/products/PackageEditor';
import { packagesComplete, type PackageLine } from '../../components/products/packages';
import { RecipeEditor, type RecipeLine } from '../../components/products/RecipeEditor';
import { useObjectUrl, useProductImage } from '../../components/products/useProductImage';
import { byId, typeTree } from '../../components/products/productRules';
import { FormDialog, formInput, formLabel } from '../../components/ui';
import type { Product, ProductType, SaveProductRequest, Unit } from '../../types/api';
import { formatAmount, parseAmount } from '../../utils/numbers';
import { shrinkImage } from '../../utils/shrinkImage';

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
        packages: product?.packages.map((p) => ({ key: p.name, name: p.name, amount: formatAmount(p.quantity), barcode: p.barcode ?? '' })) ?? [],
    };
}

/** Add, edit or just look at a product: something bought, or made of others by a recipe. */
export function ProductDialog({ tenantId, kind, product, products, types, units, readOnly, onClose }: {
    tenantId: string;
    /** Something bought, or made of other products. */
    kind: 'products' | 'recipes';
    /** None for a new one. */
    product?: Product;
    products: Product[];
    types: ProductType[];
    units: Unit[];
    readOnly: boolean;
    onClose: () => void;
}) {
    const made = kind === 'recipes';
    const queryClient = useQueryClient();
    const [initial] = useState(() => initialFields(product, units));
    const [f, setF] = useState(initial);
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
    const packagesWrong = !made && !packagesComplete(f.packages);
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
            packages: made ? [] : f.packages.map((p) => ({ name: p.name.trim(), quantity: parseAmount(p.amount)!, barcode: p.barcode.trim() || null })),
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

            {!made && <PackageEditor lines={f.packages} onChange={(packages) => set({ packages })} unitSymbol={unit?.symbol ?? ''} />}
            {made && (
                <RecipeEditor lines={f.recipe} onChange={(recipe) => set({ recipe })} products={products} units={units} exclude={product?.id} productName={f.name} />
            )}

            {!made && (
                <label className={formLabel}>
                    Barcode <span className="font-normal text-gray-400">(optional)</span>
                    <input maxLength={32} value={f.barcode} onChange={(e) => set({ barcode: e.target.value })} className={formInput} placeholder="The number under the bars" />
                </label>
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

function PictureField({ tenantId, product, picture, onChange, readOnly }: {
    tenantId: string;
    product?: Product;
    picture: Blob | null | undefined;
    onChange: (picture: Blob | null | undefined) => void;
    readOnly: boolean;
}) {
    const current = useProductImage(tenantId, product);
    const chosen = useObjectUrl(picture);
    const shown = picture === undefined ? current : chosen;

    const pick = async (file: File | undefined) => {
        if (!file) return;
        try {
            onChange(await shrinkImage(file));
        } catch {
            toast.error("This picture can't be opened. Use a JPEG, PNG or WebP.");
        }
    };

    return (
        <div className="w-32 shrink-0">
            <label className={`flex h-32 w-32 items-center justify-center overflow-hidden rounded-xl border border-dashed border-gray-300 bg-gray-50 text-gray-400 focus-within:ring-2 focus-within:ring-brand-300 ${readOnly ? '' : 'cursor-pointer hover:border-brand-400 hover:text-brand-600'}`}>
                {shown ? <img src={shown} alt="Product" className="h-full w-full object-cover" /> : readOnly ? <Package className="h-7 w-7" /> : (
                    <span className="flex flex-col items-center gap-1 text-xs"><ImagePlus className="h-6 w-6" /> Add picture</span>
                )}
                <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    aria-label="Product picture"
                    className="sr-only"
                    onChange={(e) => { void pick(e.target.files?.[0]); e.target.value = ''; }}
                />
            </label>
            {shown && !readOnly && (
                <button type="button" onClick={() => onChange(product?.imageVersion ? null : undefined)} className="mt-1.5 w-full text-xs font-medium text-gray-500 hover:text-red-600">
                    Remove picture
                </button>
            )}
        </div>
    );
}
