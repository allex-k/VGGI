'use strict';

let gl;                         // The webgl context.
let surface;                    // A surface model
let albedoTexture;
let normalTexture;
let specularTexture;
let shProgram;                  // A shader program
let spaceball;                  // A SimpleRotator object that lets the user rotate the view by mouse.
let zoomDistance = 10;
const lightOrbitRadius = 5;
const lightOrbitHeight = 3;
const lightOrbitSpeed = 0.0005;
const lightMarkerSize = 28;
let textureScale = 2.0;
const textureScaleMin = 0.25;
const textureScaleMax = 8.0;
const texturePivotStep = 0.02;
const textureScaleStep = 1.1;
const texturePivot = { u: 0.5, v: 0.5 };

// Constructor
function ShaderProgram(name, program) {

    this.name = name;
    this.prog = program;

    // Location of the attribute variable in the shader program.
    this.iAttribVertex = -1;
    this.iAttribNormal = -1;
    this.iAttribTexCoord = -1;
    this.iAttribTangent = -1;
    // Location of the uniform specifying a color for the primitive.
    this.iColor = -1;
    // Location of the uniform matrix representing the combined transformation.
    this.iModelViewProjectionMatrix = -1;
    this.iModelViewMatrix = -1;
    this.iLightPosition = -1;
    this.iIsLightMarker = -1;
    this.iLightMarkerSize = -1;
    this.iAlbedoTexture             = -1;
    this.iNormalTexture = -1;
    this.iSpecularTexture = -1;
    this.iTextureScale = -1;
    this.iTexturePivot = -1;

    this.Use = function() {
        gl.useProgram(this.prog);
    }
}

/* Draws a colored cube, along with a set of coordinate axes.
 * (Note that the use of the above drawPrimitive function is not an efficient
 * way to draw with WebGL.  Here, the geometry is so simple that it doesn't matter.)
 */
function draw(time = performance.now()) {
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.clearColor(0,0.1,0.2,1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    
    /* Set the values of the projection transformation */
    let aspectRatio = gl.drawingBufferWidth / gl.drawingBufferHeight;
    let projection = m4.perspective(Math.PI/4, aspectRatio, 0.1, 50);
    
    /* Get the view matrix from the SimpleRotator object.*/
    let modelView = spaceball.getViewMatrix();

    let rotateToPointZero = m4.axisRotation([0.707,0.707,0], 0.7);
    let translateToPointZero = m4.translation(0,0,-zoomDistance);

    let matAccum0 = m4.multiply(rotateToPointZero, modelView );
    let matAccum1 = m4.multiply(translateToPointZero, matAccum0 );
        
    /* Multiply the projection matrix times the modelview matrix to give the
       combined transformation matrix, and send that to the shader program. */
    let modelViewProjection = m4.multiply(projection, matAccum1 );

    gl.uniformMatrix4fv(shProgram.iModelViewMatrix, false, matAccum1 );
    gl.uniformMatrix4fv(shProgram.iModelViewProjectionMatrix, false, modelViewProjection );
    gl.uniform1f(shProgram.iTextureScale, textureScale);
    gl.uniform2f(shProgram.iTexturePivot, texturePivot.u, texturePivot.v);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, albedoTexture);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, normalTexture);
    gl.activeTexture(gl.TEXTURE2);
    gl.bindTexture(gl.TEXTURE_2D, specularTexture);
    const lightAngle = time * lightOrbitSpeed;
    const lightPositionObject = [
        lightOrbitRadius * Math.cos(lightAngle),
        lightOrbitHeight,
        lightOrbitRadius * Math.sin(lightAngle)
    ];
    const lightPosition = m4.transformPoint(matAccum1, lightPositionObject);
    gl.uniform3fv(shProgram.iLightPosition, lightPosition);
    
    gl.uniform4fv(shProgram.iColor, [1,1,1,1] );

    surface.Draw();

    gl.disableVertexAttribArray(shProgram.iAttribVertex);
    gl.vertexAttrib3fv(shProgram.iAttribVertex, lightPositionObject);
    gl.uniform1f(shProgram.iLightMarkerSize, lightMarkerSize);
    gl.uniform1i(shProgram.iIsLightMarker, 1);
    gl.drawArrays(gl.POINTS, 0, 1);
    gl.uniform1i(shProgram.iIsLightMarker, 0);
    gl.enableVertexAttribArray(shProgram.iAttribVertex);
}

/* Initialize the WebGL context. Called from init() */
function initGL() {
    if (!gl.getExtension("OES_standard_derivatives")) {
        throw new Error("The OES_standard_derivatives extension is not supported");
    }

    let prog = createProgram( gl, vertexShaderSource, fragmentShaderSource );

    shProgram = new ShaderProgram('Basic', prog);
    shProgram.Use();

    shProgram.iAttribVertex              = gl.getAttribLocation(prog, "vertex");
    shProgram.iAttribNormal              = gl.getAttribLocation(prog, "normal");
    shProgram.iAttribTexCoord            = gl.getAttribLocation(prog, "texCoord");
    shProgram.iAttribTangent             = gl.getAttribLocation(prog, "tangent");
    shProgram.iModelViewMatrix           = gl.getUniformLocation(prog, "ModelViewMatrix");
    shProgram.iModelViewProjectionMatrix = gl.getUniformLocation(prog, "ModelViewProjectionMatrix");
    shProgram.iLightPosition             = gl.getUniformLocation(prog, "lightPosition");
    shProgram.iIsLightMarker             = gl.getUniformLocation(prog, "isLightMarker");
    shProgram.iLightMarkerSize           = gl.getUniformLocation(prog, "lightMarkerSize");
    shProgram.iAlbedoTexture             = gl.getUniformLocation(prog, "albedoTexture");
    shProgram.iNormalTexture             = gl.getUniformLocation(prog, "normalTexture");
    shProgram.iSpecularTexture           = gl.getUniformLocation(prog, "specularTexture");
    shProgram.iTextureScale              = gl.getUniformLocation(prog, "textureScale");
    shProgram.iTexturePivot              = gl.getUniformLocation(prog, "texturePivot");
    shProgram.iColor                     = gl.getUniformLocation(prog, "color");

    gl.activeTexture(gl.TEXTURE0);
    gl.uniform1i(shProgram.iAlbedoTexture, 0);
    albedoTexture = loadTexture(
        "./assets/textures/texture_albedo.jpg",
        [255, 255, 255, 255],
        gl.TEXTURE0
    );
    gl.activeTexture(gl.TEXTURE1);
    gl.uniform1i(shProgram.iNormalTexture, 1);
    normalTexture = loadTexture(
        "./assets/textures/texture_normal.png",
        [128, 128, 255, 255],
        gl.TEXTURE1
    );
    gl.activeTexture(gl.TEXTURE2);
    gl.uniform1i(shProgram.iSpecularTexture, 2);
    specularTexture = loadTexture(
        "./assets/textures/texture_specular.jpg",
        [0, 0, 0, 255],
        gl.TEXTURE2
    );
    gl.activeTexture(gl.TEXTURE0);
    surface = new Model('Surface');

    gl.enable(gl.DEPTH_TEST);
}

function loadTexture(path, fallbackPixel, textureUnit) {
    const texture = gl.createTexture();
    if (!texture) {
        throw new Error("Could not create texture: " + path);
    }

    gl.activeTexture(textureUnit);
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texImage2D(
        gl.TEXTURE_2D,
        0,
        gl.RGBA,
        1,
        1,
        0,
        gl.RGBA,
        gl.UNSIGNED_BYTE,
        new Uint8Array(fallbackPixel)
    );
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
        gl.activeTexture(textureUnit);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
        try {
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);
        } catch (error) {
            if (!error || error.name !== "SecurityError") {
                throw error;
            }

            const message = "Serve the page and textures from the same HTTP(S) origin.";
            console.error(message, error);
            document.getElementById("message").textContent = message;
            return;
        } finally {
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        }
        draw();
    };
    image.onerror = () => {
        const message = "Could not load " + path + ". Serve the page over HTTP(S) from the same origin.";
        console.error(message);
        document.getElementById("message").textContent = message;
    };
    image.src = path;

    return texture;
}

/* Creates a program for use in the WebGL context gl, and returns the
 * identifier for that program.  If an error occurs while compiling or
 * linking the program, an exception of type Error is thrown.  The error
 * string contains the compilation or linking error.  If no error occurs,
 * the program identifier is the return value of the function.
 * The second and third parameters are strings that contain the
 * source code for the vertex shader and for the fragment shader.
 */
function createProgram(gl, vShader, fShader) {
    let vsh = gl.createShader( gl.VERTEX_SHADER );
    gl.shaderSource(vsh,vShader);
    gl.compileShader(vsh);
    if ( ! gl.getShaderParameter(vsh, gl.COMPILE_STATUS) ) {
        throw new Error("Error in vertex shader:  " + gl.getShaderInfoLog(vsh));
     }
    let fsh = gl.createShader( gl.FRAGMENT_SHADER );
    gl.shaderSource(fsh, fShader);
    gl.compileShader(fsh);
    if ( ! gl.getShaderParameter(fsh, gl.COMPILE_STATUS) ) {
       throw new Error("Error in fragment shader:  " + gl.getShaderInfoLog(fsh));
    }
    let prog = gl.createProgram();
    gl.attachShader(prog,vsh);
    gl.attachShader(prog, fsh);
    gl.linkProgram(prog);
    if ( ! gl.getProgramParameter( prog, gl.LINK_STATUS) ) {
       throw new Error("Link error in program:  " + gl.getProgramInfoLog(prog));
    }
    return prog;
}


/**
 * initialization function that will be called when the page has loaded
 */
function init() {
    let canvas;
    try {
        canvas = document.getElementById("webglcanvas");
        gl = canvas.getContext("webgl");
        if ( ! gl ) {
            throw "Browser does not support WebGL";
        }
    }
    catch (e) {
        document.getElementById("canvas-holder").innerHTML =
            "<p>Sorry, could not get a WebGL graphics context.</p>";
        return;
    }
    try {
        initGL();  // initialize the WebGL graphics context
    }
    catch (e) {
        document.getElementById("canvas-holder").innerHTML =
            "<p>Sorry, could not initialize the WebGL graphics context: " + e + "</p>";
        return;
    }

    spaceball = new TrackballRotator(canvas, draw, 0);
    const uSlider = document.getElementById("u-granularity");
    const vSlider = document.getElementById("v-granularity");
    const uValue = document.getElementById("u-granularity-value");
    const vValue = document.getElementById("v-granularity-value");
    const texturePivotValue = document.getElementById("texture-pivot-value");
    const textureScaleValue = document.getElementById("texture-scale-value");
    const updateGranularity = () => {
        uValue.textContent = uSlider.value;
        vValue.textContent = vSlider.value;
        surface.SetGranularity(Number(uSlider.value), Number(vSlider.value));
        draw();
    };
    uSlider.addEventListener("input", updateGranularity);
    vSlider.addEventListener("input", updateGranularity);

    const updateTextureControls = () => {
        texturePivotValue.textContent =
            `U: ${texturePivot.u.toFixed(2)}, V: ${texturePivot.v.toFixed(2)}`;
        textureScaleValue.textContent = `${textureScale.toFixed(2)}x`;
        draw();
    };
    window.addEventListener("keydown", event => {
        if (event.target instanceof HTMLInputElement) {
            return;
        }

        let changed = true;
        switch (event.key.toLowerCase()) {
            case "a":
                texturePivot.u = Math.max(0, texturePivot.u - texturePivotStep);
                break;
            case "d":
                texturePivot.u = Math.min(1, texturePivot.u + texturePivotStep);
                break;
            case "w":
                texturePivot.v = Math.min(1, texturePivot.v + texturePivotStep);
                break;
            case "s":
                texturePivot.v = Math.max(0, texturePivot.v - texturePivotStep);
                break;
            case "-":
            case "_":
                textureScale = Math.min(textureScaleMax, textureScale * textureScaleStep);
                break;
            case "+":
            case "=":
                textureScale = Math.max(textureScaleMin, textureScale / textureScaleStep);
                break;
            default:
                changed = false;
        }

        if (changed) {
            event.preventDefault();
            updateTextureControls();
        }
    });
    updateTextureControls();

    canvas.addEventListener("wheel", event => {
        event.preventDefault();
        zoomDistance = Math.max(4, Math.min(30, zoomDistance * Math.exp(event.deltaY * 0.001)));
        draw();
    }, { passive: false });

    const animate = time => {
        draw(time);
        requestAnimationFrame(animate);
    };
    requestAnimationFrame(animate);
}
