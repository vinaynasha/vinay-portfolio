import { Component, input } from '@angular/core';
@Component({selector:'app-project-visual',standalone:true,template:`
<div class="project-art" [class]="'project-art art-' + id()" aria-hidden="true">
  @if (logo()) { <img class="project-brand-logo" [src]="logo()" alt="" width="64" height="64" loading="lazy"> }
  @switch (id()) {
    @case ('aa-valuation') {
      <div class="valuation-grid"></div><div class="valuation-property"><i class="bi bi-buildings"></i><span>FIELD INSPECTION</span></div><div class="valuation-report"><span class="valuation-report-label">AA VALUATION</span><b>Every detail.<br>One clear report.</b><span><i class="bi bi-check2"></i> Site &amp; construction</span><span><i class="bi bi-check2"></i> Photos &amp; location</span><span><i class="bi bi-check2"></i> Review &amp; export</span></div>
    }
    @case ('balaji-forex') {
      <div class="forex-orbit"></div><span class="forex-currency forex-rupee">₹</span><span class="forex-currency forex-dollar">$</span><span class="forex-currency forex-euro">€</span><div class="forex-title">Balaji Forex<span>CURRENCY. STOCK. OPERATIONS.</span></div>
    }
    @case ('vsnapu') {
      <div class="ops-window"><div class="window-bar"><span class="mini-brand">vS<span>napU</span></span><span class="window-label">WORKSPACE</span><span class="window-dots">•••</span></div><div class="ops-layout"><div class="ops-sidebar"><i class="bi bi-grid"></i><i class="bi bi-folder2"></i><i class="bi bi-people"></i><i class="bi bi-bar-chart"></i></div><div class="ops-content"><div class="mini-heading">A bigger picture.<span>Every detail connected.</span></div><div class="kanban"><div><span>PROJECTS</span><b></b><b></b></div><div><span>IN PROGRESS</span><b></b><b></b></div><div><span>DELIVERY</span><b></b></div></div></div></div></div>
    }
    @case ('content-brain') {
      <div class="brain-orbit orbit-one"></div><div class="brain-orbit orbit-two"></div><div class="knowledge-node node-a"><i class="bi bi-file-earmark-text"></i></div><div class="knowledge-node node-b"><i class="bi bi-database"></i></div><div class="knowledge-node node-c"><i class="bi bi-file-earmark-pdf"></i></div><div class="brain-core"><i class="bi bi-stars"></i></div><div class="query-bubble">Your knowledge. Connected.<i class="bi bi-soundwave"></i></div>
    }
    @case ('ultraclean') {
      <div class="clean-line"></div><div class="clean-step"><i class="bi bi-bag"></i><span>RECEIVE</span></div><div class="clean-step"><i class="bi bi-droplet"></i><span>PROCESS</span></div><div class="clean-step"><i class="bi bi-check2-circle"></i><span>DELIVER</span></div>
    }
    @case ('reema') { <div class="divine-ring"></div><div class="divine-ring inner"></div><div class="divine-symbol">✧</div><div class="divine-type">Divines Destiny<span>CLARITY. CONNECTION. GUIDANCE.</span></div> }
    @case ('ramdarber') { <div class="commerce-card"><div class="commerce-mark">r.</div><div class="commerce-lines"><b></b><b></b><b></b></div><div class="commerce-cart"><i class="bi bi-bag-check"></i></div></div><div class="commerce-note"><i class="bi bi-shield-check"></i> Connected commerce</div> }
    @default { <div class="neutral-project"><i class="bi bi-code-square"></i><span>Software with purpose.</span></div> }
  }
  <span class="concept-label">ILLUSTRATIVE CONCEPT</span>
</div>`})
export class ProjectVisualComponent { id=input.required<string>(); logo=input<string>(); }
