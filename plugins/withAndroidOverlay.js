const { withAndroidManifest, AndroidConfig } = require('@expo/config-plugins');

const withAndroidOverlay = (config) => {
    // 1. Add SYSTEM_ALERT_WINDOW permission
    config = AndroidConfig.Permissions.withPermissions(config, [
        'android.permission.SYSTEM_ALERT_WINDOW',
        'android.permission.FOREGROUND_SERVICE',
        'android.permission.FOREGROUND_SERVICE_MEDIA_PROJECTION'
    ]);

    // 2. Add Service to AndroidManifest.xml
    config = withAndroidManifest(config, async (config) => {
        const mainApplication = AndroidConfig.Manifest.getMainApplicationOrThrow(config.modResults);

        // Add the service
        mainApplication.service = mainApplication.service || [];
        mainApplication.service.push({
            $: {
                'android:name': '.OverlayService',
                'android:enabled': 'true',
                'android:exported': 'false',
                'android:foregroundServiceType': 'mediaProjection', // Important for capture
            },
        });

        // Add the activity
        mainApplication.activity = mainApplication.activity || [];
        mainApplication.activity.push({
            $: {
                'android:name': '.CapturePermissionActivity',
                'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
                'android:exported': 'false',
            }
        });

        return config;
    });

    return config;
};

module.exports = withAndroidOverlay;
