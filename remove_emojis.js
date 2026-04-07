const fs = require('fs');
const path = require('path');

function processDir(dir) {
    fs.readdirSync(dir).forEach(file => {
        let fullPath = path.join(dir, file);
        if (fs.statSync(fullPath).isDirectory()) {
            processDir(fullPath);
        } else if (fullPath.endsWith('.cy.js')) {
            let content = fs.readFileSync(fullPath, 'utf8');
            
            // Reemplazar emojis comunes que se usaron en los archivos
            const emojis = /[🤝🛡️🏷️💳📊🔔💬💰⚡⏱️🔒♿🧪🌐👷🏢🔓⚠️✅]/gu;
            let newContent = content.replace(emojis, '');
            
            // Limpiar espacios dobles que quedan después de eliminar un emoji al inicio o entre palabras
            // pero con cuidado de no dañar código
            newContent = newContent.replace(/ ( \w)/g, '$1');
            
            // Limpiar los títulos que quedaron como " Backend" a "Backend"
            newContent = newContent.replace(/describe\(" /g, 'describe("');
            newContent = newContent.replace(/cy\.log\(" /g, 'cy.log("');
            newContent = newContent.replace(/cy\.log\(` /g, 'cy.log(`');
            
            if (content !== newContent) {
                fs.writeFileSync(fullPath, newContent, 'utf8');
                console.log('Cleaned: ' + fullPath);
            }
        }
    });
}

processDir(path.join(__dirname, 'cypress', 'e2e'));
console.log("Proceso terminado.");
