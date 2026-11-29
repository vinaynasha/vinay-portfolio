import { InjectionToken } from '@angular/core';
export interface Project { id:string; name:string; category:string; eyebrow:string; description:string; summary:string; problem:string; solution:string; tags:string[]; color:string; mark:string; logo?:string; }
export interface Portfolio { name:string; title:string; location:string; tagline:string; intro:string; contacts:Record<string,string|null>; portrait:string|null; expertise:{name:string;description:string;technologies:string[]}[]; projects:Project[]; services:string[]; approach:{name:string;detail:string}[]; }
export const CONTENT = new InjectionToken<Portfolio>('PORTFOLIO_CONTENT');
export const API_URL = new InjectionToken<string>('API_URL');
