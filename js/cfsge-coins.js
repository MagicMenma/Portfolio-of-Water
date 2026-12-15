// The same indexed STL meshes drive the technical drawing and both independent views.
(() => {
    const study = document.querySelector('#coin-design');
    if (!study) return;

    // The sticky navigation can wrap to several lines on narrow screens.
    const header = document.querySelector('.header_section');
    if (header) {
        new ResizeObserver(() => {
            study.style.setProperty('--coin-clearance', (header.offsetHeight + 8) + 'px');
        }).observe(header);
    }

    function paths(mesh, loops) {
        return loops.map(loop => 'M' + loop.map(i => mesh.vertices[i].slice(0, 2).join(' ')).join('L') + 'Z').join('');
    }

    // Intersect the raised face with y = 0. Pairs of crossings are solid intervals.
    function section(mesh) {
        const cuts = [];
        for (const loop of mesh.relief) {
            loop.forEach((id, i) => {
                const [x, y] = mesh.vertices[id];
                const [u, v] = mesh.vertices[loop[(i + 1) % loop.length]];
                if ((y > 0) !== (v > 0)) cuts.push(x - y * (u - x) / (v - y));
            });
        }
        cuts.sort((a, b) => a - b);
        let d = 'M-13.25 0V.9';
        for (let i = 0; i < cuts.length; i += 2) d += 'H' + cuts[i] + 'V1.4H' + cuts[i + 1] + 'V.9';
        return d + 'H13.25V0Z';
    }

    const vertexSource = `
        attribute vec3 position, normal;
        uniform mat3 spin;
        uniform vec2 scale;
        varying vec3 point, facing, eye;
        void main() {
            point = position;
            facing = spin * normal;
            eye = spin * (position - vec3(0., 2.5, .7));
            gl_Position = vec4(eye.xy * scale, -eye.z / 40., 1.);
        }`;

    // Warm satin brass with a darker polished relief. The two-channel footprint
    // supplies contact shading and a fine highlight along the raised edges.
    const fragmentSource = `
        precision highp float;
        varying vec3 point, facing, eye;
        uniform sampler2D stamp;
        void main() {
            vec3 n = normalize(facing);
            vec3 light = normalize(vec3(-.7, .8, 1.));
            float diffuse = max(0., dot(n, light));
            vec3 ray = reflect(normalize(vec3(eye.xy * .018, -1.)), n);
            float t = ray.x * .72 + ray.y * .46;
            float strip = exp(-pow(abs(t + .33) * 5., 2.)) + .65 * exp(-pow(abs(t - .59) * 9., 2.));
            float sheen = .5 + .5 * cos(6. * ray.y - 4. * ray.x);
            float grain = fract(sin(dot(floor(point.xy * 31.), vec2(12.9898,78.233))) * 43758.5453) - .5;
            vec3 metal = vec3(.95,.76,.49);
            vec3 color = metal * (.40 + .48 * diffuse + .12 * sheen) + vec3(.21,.25,.28) * strip;
            vec2 uv = (point.xy + vec2(16.,14.)) / 32.;
            vec2 d = vec2(-.003,.0035);
            vec2 up = texture2D(stamp, uv + d).rg;
            vec2 down = texture2D(stamp, uv - d).rg;
            if (point.z > 1.3999) {
                if (length(point.xy) < 12.74) {
                    color = vec3(.34,.17,.085) * (.68 + .43 * diffuse + .24 * sheen) + vec3(.19,.14,.07) * strip;
                }
                color += vec3(.39,.34,.25) * (down.r - up.r);
            } else if (abs(point.z - .9) < .0001) {
                float shadow = texture2D(stamp, uv + 3.5*d).r;
                color *= 1. - .22 * shadow - .20 * up.r - .11 * down.r;
                color += .24 * (down.g - up.g);
            } else if (point.z > .0001) {
                color = metal * (.25 + .49 * diffuse + .12 * sheen + .38 * strip);
                if (point.z > .9 && length(point.xy) < 12.74) color *= .65;
            }
            gl_FragColor = vec4(color + grain * .055, 1.);
        }`;

    function webglRenderer(gl, mesh, base, relief) {
        const program = gl.createProgram();
        function attach(type, source) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
            gl.attachShader(program, shader);
            gl.deleteShader(shader);
        }
        attach(gl.VERTEX_SHADER, vertexSource);
        attach(gl.FRAGMENT_SHADER, fragmentSource);
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
        gl.useProgram(program);
        gl.enable(gl.DEPTH_TEST);
        gl.enable(gl.CULL_FACE);

        // Split the shared vertices at the sharp steps in the relief.
        const data = [];
        for (let i = 0; i < mesh.triangles.length; i += 3) {
            const [a,b,c] = mesh.triangles.slice(i, i+3).map(j => mesh.vertices[j]);
            const [x,y,z] = b.map((v,k) => v - a[k]);
            const [u,v,w] = c.map((q,k) => q - a[k]);
            const normal = [y*w-z*v, z*u-x*w, x*v-y*u];
            for (const p of [a,b,c]) data.push(...p, ...normal);
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
        for (const [i, name] of ['position', 'normal'].entries()) {
            const loc = gl.getAttribLocation(program, name);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 24, i * 12);
        }

        const map = document.createElement('canvas');
        map.width = map.height = 1024;
        const ink = map.getContext('2d');
        ink.setTransform(32, 0, 0, 32, 512, 448);
        ink.fillStyle = '#0f0';
        ink.fill(base, 'evenodd');
        ink.fillStyle = '#ff0';
        ink.fill(relief, 'evenodd');
        gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, map);
        gl.generateMipmap(gl.TEXTURE_2D);
        const spin = gl.getUniformLocation(program, 'spin');
        const scale = gl.getUniformLocation(program, 'scale');
        return (matrix, zoom) => {
            const {width, height} = gl.canvas;
            gl.viewport(0, 0, width, height);
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            gl.uniformMatrix3fv(spin, false, matrix);
            gl.uniform2f(scale, zoom / 14.8, zoom * width / height / 14.8);
            gl.drawArrays(gl.TRIANGLES, 0, mesh.triangles.length);
        };
    }

    // Keep the contours interactive even on machines with WebGL disabled.
    function outlineRenderer(canvas, base, relief) {
        const ctx = canvas.getContext('2d');
        return (m, zoom) => {
            const {width, height} = canvas;
            const s = width * zoom / 29.6;
            ctx.resetTransform();
            ctx.clearRect(0, 0, width, height);
            ctx.translate(width/2, height/2);
            ctx.scale(s, -s);
            const front = m[8] >= 0;
            const steps = Math.ceil(s * 1.4);
            for (let i = 0; i <= steps; i++) {
                const z = (front ? i : steps-i) * 1.4 / steps;
                ctx.save();
                ctx.transform(m[0],m[1],m[3],m[4],m[6]*(z-.7),m[7]*(z-.7));
                ctx.translate(0,-2.5);
                const surface = i === steps || (front && z + 1.4/steps > .9);
                ctx.fillStyle = z > .9 ? '#75421f' : (surface ? '#edca95' : '#aa7945');
                ctx.fill(z > .9 ? relief : base, 'evenodd');
                ctx.restore();
            }
        };
    }

    function setup(canvas, mesh, index) {
        const base = paths(mesh, mesh.base);
        const relief = paths(mesh, mesh.relief);
        study.querySelector(index ? '#coin-plan-b' : '#coin-plan-a').setAttribute('d', base + relief);
        const shapes = [new Path2D(base), new Path2D(relief)];
        let gl = canvas.getContext('webgl', { alpha: true, antialias: true });
        let render;
        if (gl) {
            try {
                render = webglRenderer(gl, mesh, ...shapes);
            } catch (error) {
                // A canvas cannot change context type once WebGL has been requested.
                console.warn('Using the coin contour renderer.', error);
                const replacement = canvas.cloneNode(true);
                canvas.replaceWith(replacement);
                canvas = replacement;
                gl = null;
            }
        }
        if (!gl) render = outlineRenderer(canvas, ...shapes);

        let yaw, pitch, zoom, frame;
        const roll = index ? -.09 : .09;
        function draw() {
            frame = 0;
            const rect = canvas.getBoundingClientRect();
            const ratio = Math.min(3, Math.max(2, window.devicePixelRatio));
            const width = Math.round(rect.width * ratio);
            const height = Math.round(rect.height * ratio);
            if (!width || !height) return;
            if (canvas.width !== width || canvas.height !== height) {
                canvas.width = width;
                canvas.height = height;
            }
            const a = Math.cos(yaw), b = Math.sin(yaw);
            const c = Math.cos(pitch), d = Math.sin(pitch);
            const e = Math.cos(roll), f = Math.sin(roll);
            // Column-major rotation about the part centre. No perspective distortion.
            render([a*e, c*f+d*b*e, d*f-c*b*e,
                   -a*f, c*e-d*b*f, d*e+c*b*f,
                    b, -d*a, c*a], zoom);
        }
        function requestDraw() {
            if (!frame) frame = requestAnimationFrame(draw);
        }
        function action(command) {
            if (command === 'reset') {
                yaw = index ? -.31 : .31;
                pitch = -.16;
                zoom = 1;
            } else {
                const factor = command === 'in' ? 1.12 : command === 'out' ? 1/1.12 : command;
                zoom = Math.min(3, Math.max(.55, zoom * factor));
            }
            requestDraw();
        }
        canvas.addEventListener('webglcontextlost', event => event.preventDefault());
        canvas.addEventListener('webglcontextrestored', () => {
            render = webglRenderer(gl, mesh, ...shapes);
            requestDraw();
        });
        new ResizeObserver(requestDraw).observe(canvas);
        action('reset');

        const touches = new Map();
        function distance() {
            const [p,q] = touches.values();
            return Math.max(1, Math.hypot(p.clientX-q.clientX, p.clientY-q.clientY));
        }
        canvas.addEventListener('pointerdown', event => {
            if (event.button !== 0) return;
            canvas.setPointerCapture(event.pointerId);
            touches.set(event.pointerId, event);
        });
        for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
            canvas.addEventListener(name, event => touches.delete(event.pointerId));
        }
        canvas.addEventListener('pointermove', event => {
            const last = touches.get(event.pointerId);
            if (!last) return;
            const previousDistance = touches.size === 2 && distance();
            touches.set(event.pointerId, event);
            if (touches.size === 2) action(distance() / previousDistance);
            if (touches.size === 1) {
                const speed = Math.PI / canvas.clientWidth;
                yaw += (event.clientX - last.clientX) * speed;
                pitch += (event.clientY - last.clientY) * speed;
                requestDraw();
            }
        });
        // Keep model gestures local instead of advancing the page's Scrollify section.
        for (const name of ['touchstart','touchmove','touchend','mousewheel']) {
            canvas.addEventListener(name, e => e.stopPropagation(), {passive: true});
        }
        canvas.addEventListener('wheel', event => {
            event.preventDefault();
            event.stopPropagation();
            const amount = event.deltaY * (event.deltaMode ? 16 : 1);
            action(Math.exp(-Math.max(-140, Math.min(140, amount)) * .0016));
        }, { passive: false });
        canvas.addEventListener('dblclick', () => action('reset'));
        canvas.addEventListener('keydown', event => {
            switch (event.key) {
                case 'ArrowLeft': yaw -= .16; break;
                case 'ArrowRight': yaw += .16; break;
                case 'ArrowUp': pitch -= .16; break;
                case 'ArrowDown': pitch += .16; break;
                case '+': case '=': action('in'); break;
                case '-': action('out'); break;
                case 'Home': action('reset'); break;
                default: return;
            }
            event.stopPropagation();
            event.preventDefault();
            requestDraw();
        });
        return action;
    }

    function init() {
        study.querySelector('#coin-section-b').setAttribute('d', section(cfsgeCoins[1]));
        const views = Array.from(study.querySelectorAll('canvas'), (canvas, i) => setup(canvas, cfsgeCoins[i], i));
        study.querySelectorAll('[data-coin]').forEach(button => {
            button.addEventListener('click', () => views.forEach(view => view(button.dataset.coin)));
        });
    }

    // Defer GPU allocation until the visitor approaches the prototype section.
    if ('IntersectionObserver' in window) {
        const observer = new IntersectionObserver(([entry]) => {
            if (!entry.isIntersecting) return;
            observer.disconnect();
            init();
        }, {rootMargin: '100% 0px'});
        observer.observe(study);
    } else {
        init();
    }
})();
