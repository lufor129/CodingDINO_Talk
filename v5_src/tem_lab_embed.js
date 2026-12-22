/* Load the standalone lab only on its slide. srcdoc keeps it offline and isolates its CSS and Three.js. */
SAFE('TEM Lab',()=>{
  const frame=$('process-lab'),fallback=$('process-static');
  let mounted=false;
  function preview(){
    fallback.querySelector('img').src=/*PREVIEW*/;
    fallback.hidden=false;
  }
  function mount(){
    mounted=true;
    const gl=document.createElement('canvas').getContext('webgl2');
    if(!gl){preview();return}
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    fallback.hidden=true;
    frame.onload=()=>{
      const win=frame.contentWindow;
      if(!win.TEMLab){preview();return}
      win.addEventListener('keydown',e=>{
        if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented)return;
        if(e.target.closest('input,select,textarea')&&!['PageUp','PageDown','Escape'].includes(e.key))return;
        if(e.key==='Escape'){frame.blur();return}
        if(['ArrowLeft','ArrowRight','PageUp','PageDown','Home','End','o','O','n','N','p','P','f','F'].includes(e.key)){
          e.preventDefault();
          frame.blur();
          window.dispatchEvent(new KeyboardEvent('keydown',{key:e.key,cancelable:true}));
        }
      });
      win.document.querySelector('canvas').addEventListener('webglcontextlost',preview);
    };
    frame.srcdoc=/*EMBED*/;
  }
  $('process-retry').onclick=mount;
  document.addEventListener('slide',({detail})=>{
    if(detail==='proclab'){
      if(!mounted)mount();
      else frame.contentWindow.dispatchEvent(new Event('resize'));
    }else if(document.activeElement===frame)frame.blur();
  });
});
