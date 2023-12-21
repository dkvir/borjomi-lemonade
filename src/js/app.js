/* Demo JS */
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader';
import { RGBELoader } from 'three/examples/jsm/loaders/RGBELoader';
import { Observer } from "gsap/Observer";
import {RGBShiftShader} from 'three/examples/jsm/shaders/RGBShiftShader'
import {GammaCorrectionShader} from 'three/examples/jsm/shaders/GammaCorrectionShader'
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer'
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass'
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass'
import {ShaderPass} from "three/examples/jsm/postprocessing/ShaderPass";
import { BokehPass } from 'three/examples/jsm/postprocessing/BokehPass.js';
import { MathUtils } from 'three';
import { GUI } from 'dat.gui'


import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

const canvas = document.querySelector('.canvas');

let languageGeo = true;
let scene, camera, renderer, composer, mixer , action, canmat, tarkhunMat, citrusMat, pearMat, animations;
let mesh, envMap, can, rotation, dof;
let manager = new THREE.LoadingManager;
let sceneloader = new GLTFLoader(manager);
let hdriloader = new RGBELoader(manager);
const clock = new THREE.Clock();
let textureLoader = new THREE.TextureLoader()

gsap.registerPlugin(ScrollTrigger);

// import vertexShader from "../shaders/vertexshader.glsl";
// import fragmentShader from "../shaders/fragmentShader.glsl";
// import { Vector3 } from 'three';
// let mandarinBase = textureLoader.load("/images/mandarin_basecolor.jpg");
let raycaster = new THREE.Raycaster();
let mouse = new THREE.Vector2();

let textures = {};
let fruits = [];

const loadTextures = [
  {
    name: 'mandarinBase', url: '/images/mandarin_basecolor.jpg'
  },
  {
    name: 'mandarinBaseGeo', url: '/images/mandarin_basecolor_GEO.jpg'
  },
  {
    name: 'mandarinMetal', url: '/images/mandarin_metal.jpg', metal: true
  },
  {
    name: 'tarkhunbase', url: '/images/tarkhun_basecolor.jpg',
  },
  {
    name: 'tarkhunbaseGeo', url: '/images/tarkhun_basecolor_GEO.jpg'
  },
  {
    name: 'tarkhunmetal', url: '/images/tarkhun_metal.jpg', metal: true
  },
  {
    name: 'pearbase', url: '/images/pear_basecolor.jpg',
  },
  {
    name: 'pearbaseGeo', url: '/images/pear_basecolor_GEO.jpg'
  },
  {
    name: 'pearmetal', url: '/images/pear_metal.jpg', metal: true
  },
  {
    name: 'citrusbase', url: '/images/citrus_basecolor.jpg',
  },
  {
    name: 'citrusbaseGeo',  url: '/images/citrus_basecolor_GEO.jpg'
  },
  {
    name: 'citrusmetal', url: '/images/citrus_metal.jpg', metal: true
  },
]


loadTextures.forEach((texture, i) =>{
  textures[texture.name] = textureLoader.load(texture.url)

  if(!texture.metal){
    textures[texture.name].colorSpace = THREE.SRGBColorSpace;
    textures[texture.name].flipY = false;
  } else {
    textures[texture.name].flipY = false;
  }
  
})


let animating = true;
let currentIndex = 0;

const scrollOptions = [
  {
    current: 2,
    next: 4,
  },
  {
    prevous:2,
    current: 4,
    next: 5,
    texture:{
      eng:textures.mandarinBase,
      geo: textures.mandarinBaseGeo
    } 
  },
  {
    prevous:4,
    current: 5,
    next: 6,
  },
  {
    prevous: 5,
    current: 6,
    next: 8,
    texture:{
      eng:textures.pearbase,
      geo: textures.pearbaseGeo
    } 
  },
  {
    prevous: 6,
    current: 8,
    next: 10,
    texture:{
      eng: textures.citrusbase,
      geo:textures.citrusbaseGeo
    } 
  },
  {
    prevous: 8,
    current: 10,
    next: 12,
    texture:{
      eng: textures.tarkhunbase,
      geo:textures.tarkhunbaseGeo
    } 
  },
  {
    prevous: 10,
    current: 12,
    next: 14,
    texture:{
      eng: textures.mandarinBase,
      geo:textures.mandarinBaseGeo
    } 
  },
  {
    prevous: 12,
    current: 14,
    // texture: 
  },
]

let wrap = gsap.utils.wrap(0, scrollOptions.length);


const guiOpt = {
  changeLanguage:()=> {
    languageGeo = !languageGeo;
    languageChangeTextures();
  }
}
const gui = new GUI()
gui.add(guiOpt,'changeLanguage');



manager.onLoad = function (){

    window.scrollTo(0,0)
    godswork();
 
};

if(window.innerWidth >= 768){
  loadGltf('mesh/Cans.glb');
} else {
  loadGltf('mesh/Cans_mobile.glb');
}


function godswork() {
  scene = new THREE.Scene();
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  
  renderer = new THREE.WebGLRenderer({antialias: true, alpha: false, canvas });
  // renderer.setSize(1920, 1080 );
  renderer.setSize(window.innerWidth, window.innerHeight)
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  window.addEventListener('resize', onWindowResize);
  window.addEventListener('mousemove', onMouseMove);
      
  // renderer.shadowMap.enabled = true;
  // renderer.shadowMap.type = THREE.VSMShadowMap;

  // scene.fog = new THREE.Fog(0x3d0000, 2, 4.1);

  scene.environment = envMap;
  scene.background = new THREE.Color(0xffd000);
  // scene.background = envMap;

  
   rotation = 0;

  // //PP
  // const rendertarget = new THREE.WebGLRenderTarget(800,600,{samples: renderer.getPixelRatio() === 2 ? 4 : 0})
  const rendertarget = new THREE.WebGLRenderTarget(800,600,{samples: 4});

  composer = new EffectComposer(renderer, rendertarget);
  composer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  composer.setSize(window.innerWidth, window.innerHeight);

  const renderpass = new RenderPass(scene, camera);
  composer.addPass(renderpass);



  const bloom = new UnrealBloomPass( new THREE.Vector2(1,1), 0.2, 5, 0.8 );
  bloom.enabled = false;
  // composer.addPass(bloom);

  
  
  const aberration = new ShaderPass(RGBShiftShader);
  aberration.uniforms['amount'].value = 0.001;
  // composer.addPass(aberration);

  //last PP
  const gammaCorrectionpass = new ShaderPass(GammaCorrectionShader);
  composer.addPass(gammaCorrectionpass);
 


  const light = new THREE.PointLight(0xffffff, 0.5);
  light.position.y = 4;
  light.position.z = -1;
  // light.castShadow = true
  // scene.add(light);

  scene.add(mesh);

 

  createAnimation(mixer, action, animations[0]);
  
  animate();
  // changeShader();
}


function animate() {


    const deltaTime = clock.getDelta();
    
    if(mixer!= null)mixer.update(deltaTime);
    
    requestAnimationFrame(animate);
    renderer.render(scene, camera);
    // composer.render(); 
    // const elapsedTime = clock.getElapsedTime();
    
    fruits.forEach((fruit, index)=>{
      fruit.rotation.y += 0.01
    })
    
    fruits.forEach((fruit) => {
      // if (fruit.userData.velocity) {
        //   fruit.position.add(fruit.userData.velocity);
        // }
        if (fruit.userData.angularVelocity) {
          fruit.rotation.x += fruit.userData.angularVelocity.x;
          fruit.rotation.y += fruit.userData.angularVelocity.y;
          fruit.rotation.z += fruit.userData.angularVelocity.z;
          dampenAngularVelocity(fruit, 0.98); // Adjust the damping factor as needed
        }
        
        
      })
      
    

}

function onMouseMove(event) {
  // Calculate mouse coordinates
  mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
  mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

  // Update the raycaster
  raycaster.setFromCamera(mouse, camera);

  // Check for intersections with the cube
  const intersects = raycaster.intersectObjects(fruits);

  if (intersects.length > 0) {
    // Mouse is over the cube, trigger the impulse
    const impulseForce = { x: 0.1, y: 0.1, z: 0.0}; // Adjust the force as needed
    intersects.forEach((intersect) => {
      applyImpulse(intersect.object, impulseForce);
    });
  }
}
function applyImpulse(object, force) {
  // Simulate an impulse by updating the velocity or position
  object.userData.angularVelocity = new THREE.Vector3(force.x, force.y, force.z);
}

function dampenAngularVelocity(object, dampingFactor) {
  if (object.userData.angularVelocity) {
    object.userData.angularVelocity.multiplyScalar(dampingFactor);
  }
}


function createAnimation(mixer, action, clip) {
    let proxy = {
      get time() {
        return mixer.time;
      },
      set time(value) {
        action.paused = false;
        mixer.setTime(value);
        action.paused = true;
      }
    };
  

    gsap.to(proxy, {
      time: 2,
      duration: 2,
      ease: "sine.out",
      onUpdate: ()=>{
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
        
      },
      onComplete:()=>{
        animating = false;
        Observer.create({
          type: "wheel,touch",
          wheelSpeed: -1,
          onDown: () => !animating && changeCanPosition(currentIndex - 1, -1, proxy),
          onUp: () => !animating && changeCanPosition(currentIndex + 1, 1, proxy),
          tolerance: 10,
          preventDefault: true
        });
      },
    });
}    


function changeCanPosition(index, direction, proxy){

  if(direction > 0 && scrollOptions[currentIndex].next ||  direction < 0 && scrollOptions[currentIndex].prevous){
    index = wrap(index);
    animating = true;

    gsap.fromTo(proxy, {
      time: scrollOptions[currentIndex].current,
     
    },
    {
      time: direction > 0 ? scrollOptions[currentIndex].next : scrollOptions[currentIndex].prevous,
      duration: 1.6,
      ease: "power2.out",
      onUpdate: ()=>{
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
      },
      onStart: ()=>{
        setTimeout(() => {
          if(scrollOptions[currentIndex + direction].texture) canmat.map = languageGeo ? scrollOptions[currentIndex + direction].texture.geo : scrollOptions[currentIndex + direction].texture.eng
        }, 100);
      },
      onComplete:()=>{
        currentIndex = index;
        animating = false;
    }
    });
  }
}

let fov = 14;     
const planeAspectRatio = 16 / 9;
let meshDesktop = window.innerWidth >= 768 ? true : false;

function onWindowResize() {
  if(window.innerWidth >= 768){
    if(!meshDesktop){ 
      meshDesktop = true; 
      location.reload();
    }
  } else {
    if(meshDesktop){ 
      meshDesktop = false; 
      location.reload();
    }
  }
  
    camera.aspect = window.innerWidth / window.innerHeight;
    detectFov();
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function detectFov(){
  if(window.innerWidth >= 768){
    camera.fov = fov
  
    if (camera.aspect > planeAspectRatio) {
      // window too large
      camera.fov = fov;
      
    } else {
      // window too narrow
      const cameraHeight = Math.tan(MathUtils.degToRad(fov / 2));
      const ratio = camera.aspect / planeAspectRatio;
      const newCameraHeight = cameraHeight / ratio;
      camera.fov = MathUtils.radToDeg(Math.atan(newCameraHeight)) * 2;
    }
  }
}


function loadGltf(path){
  hdriloader.load('images/hdri_05.hdr', function(hdri) {
    envMap = hdri;
    envMap.mapping = THREE.EquirectangularReflectionMapping

    sceneloader.load(path, function(gltf){
      gltf.scene.traverse((child) => {
        if(child.isMesh){
          if(child.name == "Can"){  
        
            canmat = new THREE.MeshPhysicalMaterial({
              map: languageGeo ? textures.mandarinBaseGeo :  textures.mandarinBase,
              envMap: envMap,
              roughnessMap: textures.mandarinMetal,
              metalness: .6,
            })
            child.material = canmat
            can = child;
            
          }
          else if(child.name == "Tarkhun"){  
        
            tarkhunMat = new THREE.MeshPhysicalMaterial({
              map: languageGeo ? textures.tarkhunbaseGeo : textures.tarkhunbase,
              envMap: envMap,
              roughnessMap: textures.tarkhunmetal,
              metalness: .6,
            })
            child.material = tarkhunMat
            
          }
          else if(child.name == "Citrus"){  
        
            citrusMat = new THREE.MeshPhysicalMaterial({
              map: languageGeo ? textures.citrusbaseGeo : textures.citrusbase,
              envMap: envMap,
              roughnessMap: textures.citrusmetal,
              metalness: .6,
            })
            child.material = citrusMat
            
          }
          else if(child.name == "Pear"){  
        
            pearMat = new THREE.MeshPhysicalMaterial({
              map: languageGeo ? textures.pearbaseGeo : textures.pearbase,
              envMap: envMap,
              roughnessMap: textures.pearmetal,
              metalness: .6,
            })
            child.material = pearMat
            
          }
          else if(child.name.includes("_plane")){
            // console.log(child);
          }
          else if (!child.name.includes("_metal") ){
            fruits.push(child);
          }}
      })     
    mesh = gltf.scene;
    camera = gltf.cameras[0];

    setTimeout(() => {
      detectFov();
    }, 100);

    animations = gltf.animations;

    mixer = new THREE.AnimationMixer(mesh); 


    action = mixer.clipAction(animations[0]);
    action.setLoop(THREE.LoopOnce);
    action.clampWhenFinished = true;
    action.timeScale = 1 
    action.play();

    
    });
  });

}

function languageChangeTextures(){
  if(animating) return false;
  
  if(!scrollOptions[currentIndex].texture){
    canmat.map = languageGeo ?  textures.mandarinBaseGeo : textures.mandarinBase;
  } else {
    canmat.map = languageGeo ? scrollOptions[currentIndex].texture.geo : scrollOptions[currentIndex].texture.eng
  }

  tarkhunMat.map = languageGeo ? textures.tarkhunbaseGeo : textures.tarkhunbase,
  citrusMat.map = languageGeo ? textures.citrusbaseGeo : textures.citrusbase
  pearMat.map = languageGeo ? textures.pearbaseGeo : textures.pearbase
}
