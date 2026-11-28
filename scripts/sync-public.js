const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

// Helper para copiar ficheros si existen
const copyFile = (src, dest) => {
    if (fs.existsSync(src)) {
        fs.copyFileSync(src, dest);
        console.log(`Copiado: ${path.relative(root, src)} -> ${path.relative(root, dest)}`);
    } else {
        console.warn(`No encontrado: ${path.relative(root, src)}`);
    }
};

// 1. Directorio public/static para que Vercel CDN sirva /static/...
const publicStatic = path.join(root, 'public', 'static');
fs.mkdirSync(publicStatic, { recursive: true });

copyFile(path.join(root, 'static', 'tailwind.css'), path.join(publicStatic, 'tailwind.css'));
copyFile(path.join(root, 'static', 'styless.css'), path.join(publicStatic, 'styless.css'));
// Copia de seguridad con una sola 's' por si acaso
copyFile(path.join(root, 'static', 'styless.css'), path.join(publicStatic, 'styles.css'));

// 2. public/index.html (landing en /) y public/probar/index.html + public/probar.html (aplicación en /probar)
const publicIndex = path.join(root, 'public', 'index.html');
const publicProbar = path.join(root, 'public', 'probar.html');
const publicProbarDir = path.join(root, 'public', 'probar');
fs.mkdirSync(publicProbarDir, { recursive: true });
const templateLanding = path.join(root, 'templates', 'landing.html');
const templateIndex = path.join(root, 'templates', 'index.html');
copyFile(templateLanding, publicIndex);
copyFile(templateIndex, publicProbar);
copyFile(templateIndex, path.join(publicProbarDir, 'index.html'));

// 2b. index.html en la raíz: red de seguridad por si Vercel usa "." como
// Output Directory en lugar de "public". Así "/" y "/static/..." (que ya
// existen en la raíz) funcionan sin depender de la detección del framework.
copyFile(templateLanding, path.join(root, 'index.html'));

// 3. templates/static sincronizado (por si en Vercel el usuario configuró Root Directory como templates)
const templateStatic = path.join(root, 'templates', 'static');
fs.mkdirSync(templateStatic, { recursive: true });
copyFile(path.join(root, 'static', 'tailwind.css'), path.join(templateStatic, 'tailwind.css'));
copyFile(path.join(root, 'static', 'styless.css'), path.join(templateStatic, 'styless.css'));
copyFile(path.join(root, 'static', 'styless.css'), path.join(templateStatic, 'styles.css'));

function copyDirSync(src, dest) {
    fs.mkdirSync(dest, { recursive: true });
    for (const name of fs.readdirSync(src)) {
        const from = path.join(src, name);
        const to = path.join(dest, name);
        if (fs.statSync(from).isDirectory()) copyDirSync(from, to);
        else copyFile(from, to);
    }
}

// Logos: el origen es src/logos (no se sirve solo). Vercel y FastAPI los sirven desde public/logos → /logos/...
const logosSrc = path.join(root, 'src', 'logos');
const logosDest = path.join(root, 'public', 'logos');
if (fs.existsSync(logosSrc)) {
    copyDirSync(logosSrc, logosDest);
} else {
    console.warn('No encontrado: src/logos');
}

console.log('Sincronización de recursos completada para Vercel, Render y local.');
