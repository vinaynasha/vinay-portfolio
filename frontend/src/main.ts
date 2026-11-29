import { bootstrapApplication } from '@angular/platform-browser';
import { provideHttpClient } from '@angular/common/http';
import { AppComponent } from './app/app.component';
import { CONTENT, API_URL } from './app/content';
async function start() {
  try { const [content, runtime] = await Promise.all([fetch('/assets/portfolio.json').then(r=>{if(!r.ok)throw Error();return r.json();}), fetch('/assets/runtime-config.json').then(r=>{if(!r.ok)throw Error();return r.json();})]);
    await bootstrapApplication(AppComponent,{providers:[provideHttpClient(),{provide:CONTENT,useValue:content},{provide:API_URL,useValue:runtime.apiUrl}]});
  } catch { document.querySelector('app-root')!.innerHTML = '<main style="padding:10%;font-family:system-ui;color:#edf3f8;background:#0b1017;min-height:100vh"><h1>Let’s try that again.</h1><p>The portfolio could not load. Please refresh the page.</p><button onclick="location.reload()">Reload portfolio</button></main>'; }
}
void start();
