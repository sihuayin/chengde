export function startupProgress(status){
  const panel=document.createElement('div')
  status.replaceChildren(panel)
  return ()=>{
    const row=document.createElement('div')
    panel.append(row)
    return {
      update(message){row.textContent=message},
      retry(message){return new Promise(resolve=>{
        const button=document.createElement('button')
        button.textContent='重新下载'
        button.onclick=()=>{button.disabled=true;resolve()}
        row.replaceChildren(document.createTextNode(message+' '),button)
      })},
      done(){row.remove()}
    }
  }
}
