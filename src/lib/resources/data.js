// The bundled, validated list. The only place content/resources.json is imported.
import file from '../../../content/resources.json';
import { adapt } from './index.js';

export const RESOURCES = adapt(file);
