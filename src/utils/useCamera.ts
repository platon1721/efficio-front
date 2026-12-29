import { useEffect, useRef, useState } from 'react';

/** A page may use the camera only over HTTPS or on localhost. */
export const canUseCamera = () => typeof navigator.mediaDevices?.getUserMedia === 'function';

/** Shows the camera in a video element for as long as the component is there. */
export function useCamera() {
    const video = useRef<HTMLVideoElement>(null);
    const [state, setState] = useState<'starting' | 'ready' | 'failed'>('starting');

    useEffect(() => {
        if (!canUseCamera()) { setState('failed'); return; }
        let stream: MediaStream | undefined;
        let left = false;
        const stop = () => stream?.getTracks().forEach((track) => track.stop());
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment', width: { ideal: 1920 }, height: { ideal: 1080 } } })
            .then((given) => {
                stream = given;
                if (left) stop(); // closed before the permission came
                else if (video.current) video.current.srcObject = given;
            })
            .catch(() => { if (!left) setState('failed'); });
        return () => { left = true; stop(); };
    }, []);

    return { video, state, onReady: () => setState('ready') };
}
