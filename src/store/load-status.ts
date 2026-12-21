// The state of something read from the API. idle: not asked yet. failed: the API could not be
// reached, failed or answered something unexpected (what was read before is kept)
export type LoadStatus = 'idle' | 'loading' | 'loaded' | 'failed'
