import { defineConfig } from '@playwright/test';
export default defineConfig({testDir:'./tests',fullyParallel:false,workers:1,retries:0,timeout:45000,use:{baseURL:'http://127.0.0.1:4200',channel:process.env['CI']?undefined:'chrome',headless:true,trace:'retain-on-failure'},webServer:{command:'npm start',url:'http://127.0.0.1:4200',reuseExistingServer:!process.env['CI'],timeout:90000}});
