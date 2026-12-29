import { toast } from 'sonner';
import { openPicture, wholePicture } from '../../utils/picture';
import type { OpenPicture } from './PictureCropper';

/** Opens a picture for cutting, or says why it can't. */
export async function readPicture(file: Blob): Promise<OpenPicture | null> {
    try {
        return { source: await openPicture(file), view: wholePicture };
    } catch {
        toast.error("This picture can't be opened. Use a JPEG, PNG or WebP.");
        return null;
    }
}
