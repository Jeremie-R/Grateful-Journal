import java.util.Properties

plugins {
    alias(libs.plugins.android.application)
}

// The web app this shell opens full screen. Its /.well-known/assetlinks.json must list this
// app's signing key, or Chrome shows a URL bar instead of running it as a trusted app.
val webHost = "grateful.app.roberrini.com"

// To try the app against a dev server: ./gradlew assembleDebug -PwebOrigin=http://localhost:3000
val webOrigin = providers.gradleProperty("webOrigin").getOrElse("https://$webHost")

// Release signing: keystore.properties (gitignored) next to settings.gradle.kts, if present.
val keystoreProperties = Properties().apply {
    val file = rootProject.file("keystore.properties")
    if (file.exists()) file.inputStream().use { load(it) }
}

android {
    namespace = "com.roberrini.grateful"
    compileSdk = 37

    defaultConfig {
        applicationId = "com.roberrini.grateful"
        minSdk = 28
        targetSdk = 37
        versionCode = 3
        versionName = "1.1.1"
        manifestPlaceholders["webHost"] = webHost
        manifestPlaceholders["webUrl"] = "$webOrigin/"
        resValue("string", "web_origin", webOrigin)
        // The app's half of the link with the website (the site's half is assetlinks.json).
        resValue(
            "string",
            "asset_statements",
            """[{ \"relation\": [\"delegate_permission/common.handle_all_urls\"], \"target\": { \"namespace\": \"web\", \"site\": \"$webOrigin\" } }]""",
        )
    }

    buildFeatures {
        resValues = true
    }

    signingConfigs {
        if (keystoreProperties.isNotEmpty()) {
            create("release") {
                storeFile = rootProject.file(keystoreProperties.getProperty("storeFile"))
                storePassword = keystoreProperties.getProperty("storePassword")
                keyAlias = keystoreProperties.getProperty("keyAlias")
                keyPassword = keystoreProperties.getProperty("keyPassword")
            }
        }
    }

    buildTypes {
        release {
            // The app is only a shell; shrinking drops the unused library code (most of the APK).
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
            signingConfig = signingConfigs.findByName("release")
        }
    }
}

dependencies {
    implementation(libs.androidbrowserhelper)
    // Gemini Nano on the phone, for the letter in Patterns. Guava has the futures it answers with.
    implementation(libs.genai.prompt)
    implementation(libs.guava)
}
