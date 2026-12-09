const fs=require('node:fs');const path=require('node:path');
// Old-architecture libraries predate AGP 8's required namespace declaration.
// Apply only to this project's installed dependencies, never to the root SDK.
for(const moduleName of ['react-native-sqlite-storage','react-native-fs']){
 const dir=path.join(__dirname,'..','node_modules',moduleName,...(moduleName==='react-native-sqlite-storage'?['platforms','android']:['android']));const gradle=path.join(dir,'build.gradle');const manifest=path.join(dir,'src','main','AndroidManifest.xml');
 if(!fs.existsSync(gradle))throw new Error('Missing installed dependency '+moduleName);
 let content=fs.readFileSync(gradle,'utf8');const xml=fs.readFileSync(manifest,'utf8');const match=xml.match(/package="([^"]+)"/);
 if(!/\bnamespace\s*(?:=|['"])/.test(content)&&match){content=content.replace(/android\s*\{/,`android {\n    namespace "${match[1]}"`);}
 // Use the root Android plugin and Maven Central for the legacy modules.
 content=content.replace(/^\s*classpath ['"]com\.android\.tools\.build:gradle:[^'"]+['"]\s*$/m,'');
 content=content.replace(/\bjcenter\(\)/g,'mavenCentral()');
 fs.writeFileSync(gradle,content);
 // AGP 8 no longer accepts package as namespace in source manifests.
 if(match)fs.writeFileSync(manifest,xml.replace(/\s+package="[^"]+"/,''));
}

// Compile the included React Native Gradle plugin against the same Kotlin ABI as the app.
const root=path.join(__dirname,'..');
const catalog=path.join(root,'node_modules','@react-native','gradle-plugin','gradle','libs.versions.toml');
const gradle=fs.readFileSync(path.join(root,'android','build.gradle'),'utf8');
const kotlin=gradle.match(/kotlinVersion\s*=\s*"([^"]+)"/)?.[1];
const versions=fs.readFileSync(catalog,'utf8');
if(!kotlin||!/^kotlin\s*=\s*"[^"]+"/m.test(versions))throw new Error('Cannot align the React Native Kotlin version.');
fs.writeFileSync(catalog,versions.replace(/^kotlin\s*=\s*"[^"]+"/m,`kotlin = "${kotlin}"`));
