// Build the offline browser data: node convert-stl.cjs "Part 3_A Thick.stl" "Part 3_B New.stl"
// Both parts lie flat with the relief facing +Z. Units are millimetres.
const fs = require('node:fs');
const path = require('node:path');

function readCoin(file) {
    const data = fs.readFileSync(file);
    const count = data.readUInt32LE(80);
    if (data.length !== 84 + 50 * count) throw Error('Expected a binary STL: ' + file);

    const vertices = [], triangles = [], ids = new Map();
    for (let face = 0; face < count; face++) {
        for (let j = 0; j < 3; j++) {
            const offset = 96 + face * 50 + j * 12;
            const point = [0, 4, 8].map(k => data.readFloatLE(offset + k));
            const key = point.join(',');
            if (!ids.has(key)) {
                ids.set(key, vertices.length);
                vertices.push(point);
            }
            triangles.push(ids.get(key));
        }
    }
    const xs = vertices.map(p => p[0]);
    const centre = (Math.min(...xs) + Math.max(...xs)) / 2;
    for (const p of vertices) {
        p[0] -= centre;
        for (let k = 0; k < 3; k++) p[k] = +p[k].toFixed(5);
    }
    const levels = [...new Set(vertices.map(p => p[2]))].sort((a,b) => a-b);
    if (levels.join() !== '0,0.9,1.4') throw Error('Check the coin dimensions before updating the drawing.');

    // Adjacent triangles share opposite edges. Cancelling them leaves just the
    // closed outlines, including the keyring opening and the cutouts in letters.
    function outlines(z) {
        const next = new Map();
        for (let i = 0; i < triangles.length; i += 3) {
            const t = triangles.slice(i, i + 3);
            if (t.some(v => vertices[v][2] !== z)) continue;
            t.forEach((a, j) => {
                const b = t[(j + 1) % 3];
                if (!next.delete(b + ',' + a)) next.set(a + ',' + b, [a, b]);
            });
        }
        const edges = new Map(next.values()), loops = [];
        while (edges.size) {
            const start = edges.keys().next().value;
            let v = start;
            const loop = [];
            do {
                loop.push(v);
                if (!edges.has(v)) throw Error('Open contour in ' + file);
                const end = edges.get(v);
                edges.delete(v);
                v = end;
            } while (v !== start);
            loops.push(loop);
        }
        return loops;
    }
    console.log(path.basename(file), count, 'triangles,', vertices.length, 'vertices');
    return { vertices, triangles, base: outlines(0), relief: outlines(1.4) };
}

if (process.argv.length !== 4) throw Error('Supply the foundation and bear STL files, in that order.');
const coins = process.argv.slice(2).map(readCoin);
const output = '// Generated from the two STL meshes by convert-stl.cjs.\n' +
    'const cfsgeCoins = ' + JSON.stringify(coins) + ';\n';
fs.writeFileSync(path.join(__dirname, 'coins.js'), output);
