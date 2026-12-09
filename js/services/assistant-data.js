import {can} from '../core/enterprise-api.js';
import {program} from './program.js';
export function requireControlAccess(){if(!can('assistant.read'))throw Error('Tu cuenta no tiene permiso para consultar el asistente.');}
export function readAdminRecords(){requireControlAccess();const value=program();return {rows:value.rows,available:value.revision>0,fileName:value.source?.name||'',updatedAt:value.updatedAt};}
