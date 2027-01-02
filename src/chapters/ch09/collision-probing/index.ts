import { meta } from './meta'
export default { ...meta, load: () => import('./Lab') }
