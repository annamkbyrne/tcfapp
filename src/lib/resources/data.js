// The bundled, validated list. The only place content/resources.json is imported.
// Only the `resources` array is imported, so the file's other top-level data (review notes, keyword lists) is tree-shaken out.
import { resources } from '../../../content/resources.json';
import { adapt } from './index.js';

export const RESOURCES = adapt({ resources });
