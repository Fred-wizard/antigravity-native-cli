import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { createReadStream, existsSync } from 'node:fs';
import { copyFile, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

process.env.AGY_CLI_DISABLE_AUTO_UPDATE = 'true';
const entry = pathToFileURL(process.argv[2]);
const { default: plugin } = await import(entry.href);
const { auth } = await plugin.server();
const signal = AbortSignal.timeout(300_000);
const curl = join(process.env.SystemRoot || 'C:\\Windows', 'System32', 'curl.exe');

async function windowsDownload(url, file, signal) {
    if (new URL(url).protocol !== 'https:') throw new Error('The agy download requires HTTPS.');
    await new Promise((resolve, reject) => {
        const child = spawn(curl, ['--fail', '--location', '--proto', '=https', '--connect-timeout', '20',
            '--max-time', '285', '--progress-bar', '--output', file, url], { signal, stdio: 'inherit', windowsHide: true });
        child.once('error', reject);
        child.once('close', code => code === 0 ? resolve() : reject(new Error(`agy download failed (curl exit ${code}).`)));
    });
    return sha512(file);
}

async function sha512(file) {
    const hash = createHash('sha512');
    for await (const chunk of createReadStream(file)) hash.update(chunk);
    return hash.digest('hex');
}

if (!await auth.cli.installed()) {
    const { installAgy } = await import(new URL('./install.mjs', entry).href);
    const bundled = new URL('./dependencies/agy.exe', import.meta.url);
    if (process.platform === 'win32' && process.arch === 'x64' && existsSync(bundled)) {
        const manifest = JSON.parse(await readFile(new URL('./dependencies/windows_amd64.json', import.meta.url), 'utf8'));
        console.log('Installing the bundled official Windows x64 Antigravity CLI...');
        await installAgy({ signal, manifest, async downloadFile(_url, file) {
            await copyFile(bundled, file);
            return sha512(file);
        } });
    } else if (existsSync(curl)) {
        await installAgy({ signal, downloadFile: windowsDownload });
    } else {
        await auth.cli.install({ signal });
    }
}
if (!await auth.cli.installed()) throw new Error('Magpie could not find Antigravity CLI after setup.');
console.log('Antigravity CLI is ready.');
const { prepareWindowsToolBridge } = await import(new URL('./index.mjs', entry).href);
await prepareWindowsToolBridge();
console.log('Windows tool bridge is ready.');
