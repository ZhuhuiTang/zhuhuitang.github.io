import {mkdir, readFile, writeFile, copyFile, readdir, stat} from "node:fs/promises"
import {join} from "node:path"
import {fileURLToPath} from "node:url"
import {stripTypeScriptTypes} from "node:module"

const src = fileURLToPath(new URL("./", import.meta.url))
const dist = join(src, "../dist")
const assets = join(dist, "assets/v15")
await mkdir(assets, {recursive:true})
for (const file of await readdir(src)) {
  if (/\.(webp|woff2)$/.test(file) || ["academic.js","academic.css"].includes(file)) {
    if ((await stat(join(src,file))).size < 160) throw new Error("Missing binary asset: "+file)
    await copyFile(join(src,file),join(assets,file))
  }
}

// Keep the original portfolio URLs as actual static pages, even without JS.
const routes = {
  "home-screen": "/",
  "projects-screen": "/projects/",
  "sensing-screen": "/projects/multimodal-physiological-sensing/",
  "insomnia-screen": "/projects/interactive-insomnia-knowledge-system/",
  "voice-screen": "/projects/questionnaire-data-entry-tool/",
  "papers-screen": "/publications/",
}
const template = await readFile(join(src,"academic.html"),"utf8")
const [nav,...parts] = template.trim().split(/\n(?=<div class="screen" id=)/)
const pages = Object.fromEntries(parts.map(html=>[html.match(/id="([^"]+)"/)[1],html]))
const esc = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')

// Retain the three original abstract links and their figures from the repository.
const source = await readFile(join(src,"../src/publicationData.ts"),"utf8")
const {publications} = await import("data:text/javascript;base64,"+Buffer.from(stripTypeScriptTypes(source)).toString("base64"))
const journalLinks = [...pages["home-screen"].matchAll(/<li><div class="paper-source">([^<]+)<\/div><h3>(<a href="https:[^"]+">[^<]+<\/a>)<\/h3>/g)]
const recent = journalLinks.map(([,venue,link])=>'<article><p class="citation">'+venue+'</p><h2>'+link+'</h2></article>')
const papers = publications.map((p,i)=>{
  const d = p.details
  const id = "publication-"+String(i+1).padStart(2,"0")
  return `<article id="${id}">
    <p class="citation">${[d.journal,d.year,d.authorRole].filter(Boolean).map(esc).join(' · ')}</p>
    <h2><a href="${esc(d.paper.href)}">${esc(p.title)}</a></h2>
    <p>${esc(d.authors)}</p><p>${esc(d.citation)}</p><p>${esc(d.summary)}</p>
    <a class="project-view" href="${esc(d.paper.href)}">${esc(d.paper.label)}</a>
    <details><summary>Abstract</summary>${d.researchSummary.map(t=>'<p>'+esc(t)+'</p>').join('')}
    <img src="${esc(p.image)}" alt="${esc(p.alt)}" loading="lazy"></details></article>`
})
pages["papers-screen"] = `<div id="papers-screen" class="screen"><main class="page-container publication-archive">
  <a class="projects-back-link" href="/#publications">Back to home</a>
  <h1>Publications</h1>${[...recent,...papers].join("\n")}</main></div>`

async function save(folder, html) {
  const dir=join(dist,folder)
  await mkdir(dir,{recursive:true})
  await writeFile(join(dir,"index.html"),html)
}
for (const [key,path] of Object.entries(routes)){
  // Keep the original Portfolio URL for the standalone bilingual project page.
  if (key === "sensing-screen") {
    await save(path, await readFile(join(src, "multimodal-sensing.html"), "utf8"))
    continue
  }
  if (key === "voice-screen") {
    await save(path, await readFile(join(src, "formentry-project.html"), "utf8"))
    continue
  }
  const content=pages[key]
  if(!content) throw new Error("No content for "+path)
  const title=content.match(/<h1[^>]*>(.*?)<\/h1>/s)?.[1].replace(/<[^>]+>/g,'').trim()
  const heading=key==='home-screen'?'Zhuhui Tang | Academic Homepage':title+' | Zhuhui Tang'
  const body=(nav+content).replace(/href="#([^"]+)"/g,(_,id)=>{
    const url = routes[id] || '/#'+id
    return 'href="'+(key==='home-screen' && url.startsWith('/') && !url.startsWith('/projects/') ? '#'+id : url)+'"'
  })
  await save(path,`<!doctype html><html lang="en"><head><meta charset="utf-8">
  <title>${heading}</title><meta name="viewport" content="width=device-width,initial-scale=1">
  <meta name="robots" content="noindex"><link rel="icon" href="/favicon.svg">
  <link rel="stylesheet" href="/assets/v15/academic.css"><script defer src="/assets/v15/academic.js"></script>
  </head><body><div id="root">${body}</div></body></html>`)
}
for(const [folder,to] of [['hobbies','/#hobbies'],['research','/']]){
  await save(folder,`<!doctype html><html lang="en"><head><title>Zhuhui Tang</title><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${to}"></head><body><a href="${to}">Zhuhui Tang</a></body></html>`)
}
await writeFile(join(dist,"404.html"),'<!doctype html><title>Page not found | Zhuhui Tang</title><h1>Page not found</h1><a href="/">Home</a> · <a href="/projects/">Projects</a>')
await writeFile(join(dist,".nojekyll"),"")
console.log("Prepared",Object.values(routes),recent.length+papers.length,"papers")
