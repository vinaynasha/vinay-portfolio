import { Component, inject, signal, computed, ViewChild, ElementRef, AfterViewInit, OnDestroy } from '@angular/core';
import { CONTENT, Project } from './content';
import { ProjectVisualComponent } from './project-visual.component';
import { ContactComponent } from './contact.component';
@Component({selector:'app-root',standalone:true,imports:[ProjectVisualComponent,ContactComponent],templateUrl:'./app.component.html'})
export class AppComponent implements AfterViewInit,OnDestroy {
  readonly content=inject(CONTENT); readonly year=new Date().getFullYear(); menuOpen=signal(false); theme=signal('dark'); filter=signal('All projects'); active=signal('home'); selected=signal<Project|null>(null); selectedService=signal(''); readonly filters=['All projects','Software','AI & Automation','Commerce'];
  projects=computed(()=>this.content.projects.filter(p=>this.filter()==='All projects'||p.category===this.filter()));
  contacts=computed(()=>Object.entries(this.content.contacts).filter((entry):entry is [string,string]=>!!entry[1]));
  @ViewChild('projectDialog') projectDialog!:ElementRef<HTMLDialogElement>; private observer?:IntersectionObserver;
  constructor(){try{this.theme.set(localStorage.getItem('portfolio-theme')==='light'?'light':'dark');}catch{} document.documentElement.dataset['theme']=this.theme();}
  toggleTheme(){this.theme.update(v=>v==='dark'?'light':'dark');document.documentElement.dataset['theme']=this.theme();try{localStorage.setItem('portfolio-theme',this.theme());}catch{}}
  nav(){this.menuOpen.set(false);}
  openProject(p:Project){this.selected.set(p);requestAnimationFrame(()=>this.projectDialog.nativeElement.showModal());}
  closeProject(){this.projectDialog.nativeElement.close();}
  chooseService(service:string){this.selectedService.set(service);document.querySelector('#contact')?.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}
  ngAfterViewInit(){this.observer=new IntersectionObserver(entries=>{for(const entry of entries)if(entry.isIntersecting)this.active.set(entry.target.id);},{rootMargin:'-15% 0px -65% 0px'});document.querySelectorAll('main > section[id]').forEach(el=>this.observer!.observe(el));}
  ngOnDestroy(){this.observer?.disconnect();}
  techLogo(name:string){const logos:Record<string,string>={'Angular':'angular','TypeScript':'typescript','JavaScript':'javascript','Bootstrap':'bootstrap','HTML':'html5','CSS':'css','ASP.NET Core':'dotnet','.NET':'dotnet','PostgreSQL':'postgresql','Google Cloud Platform':'googlecloud','Cloudflare':'cloudflare','GitHub':'github','Claude Code':'claude'};return logos[name]?'/assets/tech/'+logos[name]+'.svg':null;}
  techIcon(name:string){const icons:Record<string,string>={'Angular':'bi-hexagon','TypeScript':'bi-filetype-tsx','JavaScript':'bi-filetype-js','Bootstrap':'bi-bootstrap','HTML':'bi-filetype-html','CSS':'bi-filetype-css','ASP.NET Core':'bi-braces','.NET':'bi-code-square','C#':'bi-hash','REST APIs':'bi-plug','Entity Framework Core':'bi-diagram-3','Microsoft SQL Server':'bi-database','PostgreSQL':'bi-database-check','pgvector':'bi-diagram-2','AWS':'bi-cloud','Google Cloud Platform':'bi-cloud-check','Cloudflare':'bi-cloud-haze2','IIS':'bi-hdd-network','Windows Server':'bi-windows','GitHub':'bi-github','OpenAI':'bi-stars','ChatGPT Codex':'bi-terminal','Claude Code':'bi-code-slash','Agentic AI':'bi-cpu','Model Context Protocol (MCP)':'bi-usb-symbol','Retrieval-Augmented Generation (RAG)':'bi-file-earmark-text','AI-powered workflow automation':'bi-gear-wide-connected'};return icons[name]||'bi-code';}
}
