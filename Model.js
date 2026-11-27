// Constructor
function Model(name) {
    this.name = name;
    this.iVertexPosBuff = gl.createBuffer();
    this.iNormalBuff = gl.createBuffer();
    this.iIndexBuff = gl.createBuffer();
    this.count = 0;
    this.uCount = 200;
    this.vCount = 200;
    this.vertices = [];
    this.indexes = new Uint16Array(0);

    // set the vertex attribute pointer to the buffer containing the vertex positions
    gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexPosBuff);
    gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(shProgram.iAttribVertex);

    gl.bindBuffer(gl.ARRAY_BUFFER, this.iNormalBuff);
    gl.vertexAttribPointer(shProgram.iAttribNormal, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(shProgram.iAttribNormal);

    this.SetGranularity = function(uCount, vCount) {
        this.uCount = uCount;
        this.vCount = vCount;
        this.vertices = CreateSurfaceVertexPositions(-0.8, 0.8, uCount, vCount);
        this.normals = CreateSurfaceVertexNormals(this.vertices, uCount, vCount);
        this.indexes = CreateSurfaceVertexIndexes(uCount, vCount);
        this.count = this.vertices.length / 3;

        gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexPosBuff);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STREAM_DRAW);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.iNormalBuff);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.normals), gl.STREAM_DRAW);
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuff);
        gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indexes, gl.STREAM_DRAW);
    };

    this.SetGranularity(this.uCount, this.vCount);

    this.Draw = function() {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuff);
        for (let i = 0; i < this.uCount - 1; i++) {
            gl.drawElements(
                gl.TRIANGLE_STRIP,
                this.vCount * 2,
                gl.UNSIGNED_SHORT,
                i * this.vCount * 2 * Uint16Array.BYTES_PER_ELEMENT
            );
        }
    }
}

function deg2rad(angle) {
    return angle * Math.PI / 180;
}
const sin = a => Math.sin(a);
const cos = a => Math.cos(a);
const tg  = a => Math.tan(a);
const pi = Math.PI

function CreateSurfaceVertexPositions(start = -1, end = 1, uCount = 20, vCount = uCount)
{
    function linspace(start, stop, num, endpoint = true) {
        const div = endpoint ? (num - 1) : num;
        const step = (stop - start) / div;
        return Array.from({length: num}, (_, i) => start + step * i);
    }

    const u = linspace(start, end, uCount);
    const v = linspace(start * 3, end * 3, vCount);
    const vertexList = [];
    
    // ==== Twice Oblique Trochoid Cylindroid ====
    const H = 0, c = 5, alpha = 0.033*pi, phi = 0;
    const p = 12*pi, theta0 = 0.5;
    const theta = u => p*u + theta0
    const x = (u, v) => c*u + v*(sin(phi) + tg(alpha)*cos(phi)*cos(theta(u)))
    const y = (u, v) => v*tg(alpha)*sin(theta(u))
    const z = (u, v) => H + v*(tg(alpha)*sin(phi)*cos(theta(u))-cos(phi))
     
    // vertices
    for (let i = 0; i < uCount; i++){
        for (let j = 0; j < vCount; j++)
        {
            vertexList.push(x(u[i], v[j]), y(u[i], v[j]), z(u[i], v[j]))
        }
    }

    // for (let j=0; j<n; j++){
    //     for (let i=0; i<n; i++)
    //     {
    //         vertexList.push(x(u[i], v[j]), y(u[i], v[j]), z(u[i], v[j]))
    //     }
    // }

    // // U lines
    // for (let i=0; i<n; i++){
    //     for (let j=0; j<n; j++)
    //     {
    //         vertexList.push(x(u[i], v[j]), y(u[i], v[j]), z(u[i], v[j]))
    //     }
    // }

    // // V lines 
    // for (let j=0; j<n; j++){
    //     for (let i=0; i<n; i++)
    //     {
    //         vertexList.push(x(u[i], v[j]), y(u[i], v[j]), z(u[i], v[j]))
    //     }
    // }

    // // ==== Parabola ====
    // // U lines
    // // let arr = [];
    // for (let i=0; i<n; i++){
    //     for (let j=0; j<n; j++)
    //         vertexList.push( u[i], v[j], u[i]*u[i] + v[j]*v[j] );
    // }
    // // V lines
    // for (let j=0; j<n; j++){
    //     for (let i=0; i<n; i++)
    //         vertexList.push( u[i], v[j], u[i]*u[i] + v[j]*v[j] );
    // }

    // ===================

    // // V lines
    // for (let v=start; v<=end; v+=step) {
    //     vertexList.push( u, v, u*u + v*v );
    // }

    // cylinder
    // for (let i=0; i<360; i+=2) {
    //     vertexList.push( Math.sin(deg2rad(i)), 1, Math.cos(deg2rad(i)) );
    //     vertexList.push( Math.sin(deg2rad(i)), 0, Math.cos(deg2rad(i)) );
    // }

    return vertexList;
}

function CreateSurfaceVertexIndexes(uCount = 20, vCount = uCount)
{
    //for triangle strips
    let indexList = new Uint16Array(2 * vCount * (uCount - 1));
    let k = 0;
    for(let r = 0; r < uCount - 1; r++) // r - row, c - column
    {
        for(let c = 0; c < vCount; c++)
        {
            indexList[k++] = r * vCount + c;
            indexList[k++] = (r + 1) * vCount + c;
        }
    }
    return indexList;
}

function CreateSurfaceVertexNormals(vertices, uCount, vCount)
{
    const normals = [];
    const positionAt = (u, v) => {
        const offset = (u * vCount + v) * 3;
        return [vertices[offset], vertices[offset + 1], vertices[offset + 2]];
    };

    for (let u = 0; u < uCount; u++) {
        for (let v = 0; v < vCount; v++) {
            const uTangentStart = positionAt(Math.max(u - 1, 0), v);
            const uTangentEnd = positionAt(Math.min(u + 1, uCount - 1), v);
            const vTangentStart = positionAt(u, Math.max(v - 1, 0));
            const vTangentEnd = positionAt(u, Math.min(v + 1, vCount - 1));

            const tangentU = uTangentEnd.map((value, axis) => value - uTangentStart[axis]);
            const tangentV = vTangentEnd.map((value, axis) => value - vTangentStart[axis]);
            const normal = [
                tangentU[1] * tangentV[2] - tangentU[2] * tangentV[1],
                tangentU[2] * tangentV[0] - tangentU[0] * tangentV[2],
                tangentU[0] * tangentV[1] - tangentU[1] * tangentV[0]
            ];
            const length = Math.hypot(normal[0], normal[1], normal[2]);

            normals.push(normal[0] / length, normal[1] / length, normal[2] / length);
        }
    }

    return normals;
}