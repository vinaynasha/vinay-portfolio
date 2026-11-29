import { Component, inject, input, effect, signal, OnInit, OnDestroy } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { firstValueFrom, timeout } from 'rxjs';
import { API_URL, CONTENT } from './content';
@Component({selector:'app-contact',standalone:true,imports:[ReactiveFormsModule],templateUrl:'./contact.component.html'})
export class ContactComponent implements OnInit, OnDestroy {
  readonly content=inject(CONTENT); private http=inject(HttpClient); private api=inject(API_URL); private fb=inject(FormBuilder);
  selectedService=input(''); sending=signal(false); success=signal(''); error=signal(''); preparing=signal(true); token=''; requestId=crypto.randomUUID(); private challengeReadyAt=0; private refreshTimer?:ReturnType<typeof setInterval>;
  form=this.fb.nonNullable.group({name:['',[Validators.required,Validators.minLength(2),Validators.maxLength(100)]],email:['',[Validators.required,Validators.email,Validators.maxLength(254)]],phone:['',[Validators.maxLength(30),Validators.pattern(/^[+\d\s().-]*$/)]],company:['',[Validators.maxLength(150)]],service:['',[Validators.required]],description:['',[Validators.required,Validators.minLength(30),Validators.maxLength(5000)]],website:[''],consent:[false,Validators.requiredTrue]});
  constructor(){effect(()=>{if(this.selectedService())this.form.controls.service.setValue(this.selectedService());});}
  ngOnInit(){void this.prepare(); this.refreshTimer=setInterval(()=>{if(!this.sending()) void this.prepare();}, 60*60*1000);}
  ngOnDestroy(){clearInterval(this.refreshTimer);}
  invalid(field:keyof typeof this.form.controls){const c=this.form.controls[field];return c.invalid && c.touched;}
  async prepare(){this.preparing.set(true);try{const result=await firstValueFrom(this.http.get<{token:string}>(this.api+'/api/contact/challenge').pipe(timeout(90000)));this.token=result.token;this.challengeReadyAt=performance.now()+2000;}catch{this.token='';}finally{this.preparing.set(false);}}
  async submit(){
    this.form.markAllAsTouched();this.error.set('');if(this.form.invalid){this.error.set('Please check the highlighted fields.');return;}
    this.sending.set(true);
    try{
      if(!this.token)await this.prepare();
      if(!this.token)throw new Error('unavailable');
      // Respect the server's minimum challenge age, including rapid autofill submissions.
      const wait=this.challengeReadyAt-performance.now();
      if(wait>0)await new Promise(resolve=>setTimeout(resolve,wait+50));
      const result=await firstValueFrom(this.http.post<{reference:string}>(this.api+'/api/enquiries',{...this.form.getRawValue(),token:this.token,requestId:this.requestId}).pipe(timeout(90000)));
      this.success.set(result.reference);this.form.reset();this.requestId=crypto.randomUUID();void this.prepare();
    }catch(e){
      const code=e instanceof HttpErrorResponse?e.status:0;
      if(code===429)this.error.set('Too many requests. Please wait a few minutes before trying again.');
      else if(code===400){this.error.set('The form verification expired or a field needs attention. Please check your details and try again.');void this.prepare();}
      else this.error.set('Your enquiry could not be confirmed. Your text is still here. Please try again in a moment.');
    }finally{this.sending.set(false);}
  }
}
