import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("EAS CONFIG: Production profile specifically configured to output installable Android APK", () => {
  const easContent = fs.readFileSync("eas.json", "utf8");
  const easConfig = JSON.parse(easContent);

  // 1. Android buildType MUST be "apk" (NOT "app-bundle" / AAB)
  assert.strictEqual(
    easConfig.build?.production?.android?.buildType,
    "apk",
    'eas.json production profile must configure android.buildType to "apk"'
  );

  // 2. autoIncrement must be preserved
  assert.strictEqual(
    easConfig.build?.production?.autoIncrement,
    true,
    "eas.json production profile must have autoIncrement enabled"
  );

  // 3. remote appVersionSource must be preserved
  assert.strictEqual(
    easConfig.cli?.appVersionSource,
    "remote",
    'eas.json cli must specify appVersionSource as "remote"'
  );

  // 4. production profile MUST NOT enable development client
  assert.strictEqual(
    Boolean(easConfig.build?.production?.developmentClient),
    false,
    "eas.json production profile must not enable developmentClient"
  );
});

test("ANDROID CONFIG: Application package identity and EAS Project linkage", () => {
  const appContent = fs.readFileSync("app.json", "utf8");
  const appConfig = JSON.parse(appContent);

  const expo = appConfig.expo;
  assert.ok(expo, "app.json must have expo configuration");

  // 1. Valid Android package name
  assert.strictEqual(
    expo.android?.package,
    "com.werewolf.distributor",
    'app.json must specify android package "com.werewolf.distributor"'
  );

  // 2. EAS Project ID is linked
  assert.ok(
    expo.extra?.eas?.projectId,
    "app.json must have extra.eas.projectId defined"
  );
  assert.match(
    expo.extra.eas.projectId,
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    "app.json must preserve valid EAS projectId UUID format"
  );

  // 3. App icon assets exist on disk
  assert.ok(fs.existsSync("assets/icon.png"), "assets/icon.png must exist");
  assert.ok(
    fs.existsSync("assets/adaptive-icon.png"),
    "assets/adaptive-icon.png must exist"
  );
  assert.ok(fs.existsSync("assets/favicon.png"), "assets/favicon.png must exist");
});
