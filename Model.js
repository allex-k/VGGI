// Constructor
function Model(name) {
    this.name = name;
    this.iVertexPosBuff = gl.createBuffer();
    this.iIndexBuff = gl.createBuffer();
    this.count = 0;
    this.n = 200; // num vertices per polyline
    this.vertices = CreateSurfaceVertexPositions(-0.8, 0.8, this.n);
    this.indexes = CreateSurfaceVertexIndexes(this.n);
  
    gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexPosBuff);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(this.vertices), gl.STREAM_DRAW);

    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuff);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, this.indexes, gl.STREAM_DRAW);

    // set the vertex attribute pointer to the buffer containing the vertex positions
    gl.bindBuffer(gl.ARRAY_BUFFER, this.iVertexPosBuff);
    gl.vertexAttribPointer(shProgram.iAttribVertex, 3, gl.FLOAT, false, 0, 0);
    gl.enableVertexAttribArray(shProgram.iAttribVertex);

    this.count = this.vertices.length/3;

    this.Draw = function() {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.iIndexBuff);
        for (let i=0; i<this.n*2; i++) {
            
            gl.drawElements(gl.TRIANGLE_STRIP, this.n*2, gl.UNSIGNED_SHORT, i*this.n*2);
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

function CreateSurfaceVertexPositions(start = -1, end = 1, n = 20)
{
    function linspace(start, stop, num, endpoint = true) {
        const div = endpoint ? (num - 1) : num;
        const step = (stop - start) / div;
        return Array.from({length: num}, (_, i) => start + step * i);
    }

    u = linspace(start, end, n);
    v = linspace(start*3, end*3, n);
    vertexList = [];
    
    // ==== Twice Oblique Trochoid Cylindroid ====
    const H = 0, c = 5, alpha = 0.033*pi, phi = 0;
    const p = 12*pi, theta0 = 0.5;
    const theta = u => p*u + theta0
    const x = (u, v) => c*u + v*(sin(phi) + tg(alpha)*cos(phi)*cos(theta(u)))
    const y = (u, v) => v*tg(alpha)*sin(theta(u))
    const z = (u, v) => H + v*(tg(alpha)*sin(phi)*cos(theta(u))-cos(phi))
     
    // vertices
    for (let i=0; i<n; i++){
        for (let j=0; j<n; j++)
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

function CreateSurfaceVertexIndexes(n=20)
{
    //for triangle strips
    let indexList = new Uint16Array(2*n*(n-1));
    let k = 0;
    for(let r=0; r<n-1; r++) // r - row, c - column
    {
        for(let c=0; c<n; c++)
        {
            indexList[k++] = r*n + c;
            indexList[k++] = (r+1)*n + c;
        }
    }
    return indexList;
}