import { NativeModules, Platform } from 'react-native';

const { OverlayModule } = NativeModules;

export const startOverlay = () => {
    if (Platform.OS === 'android') {
        OverlayModule.startService();
    } else {
        console.warn("Overlay is only available on Android");
    }
};

export const stopOverlay = () => {
    if (Platform.OS === 'android') {
        OverlayModule.stopService();
    }
};

export const requestCapturePermission = () => {
    if (Platform.OS === 'android') {
        OverlayModule.requestCapturePermission();
    }
};
export const isActive = async (): Promise<boolean> => {
    if (Platform.OS === 'android') {
        return await OverlayModule.isActive();
    }
    return false;
};
