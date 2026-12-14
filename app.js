import './style.css'
import {home} from './src/campaign/catalog.js'
if(home)import('./src/campaign/town.js')
else import('./main.js')
