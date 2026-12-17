// All site content in one place so it is easy to edit (and later, from /admin).
const M = p => `./media/${p}`;

export const media = {
  film: { type: 'video', src: M('film.mp4'), srcSmall: M('film-m.mp4'), poster: M('film-poster.jpg'), label: 'On site' },
};

export const services = [
  { tag: 'TC1 · TC2', title: 'Raft slabs', body: 'Engineered rib raft and polystyrene raft foundations, the go-to for new homes on good Canterbury ground.', img: 'svc-raft.jpg' },
  { tag: 'Waffle pod', title: 'Waffle pod slabs', body: 'Pods, ribs and mesh laid to the engineer’s grid for a stiff, fast, cost-effective floor.', img: 'svc-pods.jpg' },
  { tag: 'TC3', title: 'TC3 foundations', body: 'Enhanced and surface structure foundations for land that needs more, built exactly to the specific design.', img: 'svc-tc3.jpg' },
  { tag: 'Pour day', title: 'Pump & pour', body: 'Concrete, pump and crew lined up for one clean pour. Screeded, floated and saw-cut on time.', img: 'svc-pour.jpg' },
  { tag: 'Smaller jobs', title: 'Garage & extension slabs', body: 'Garages, sheds, granny flats and additions, tied in properly to what’s already there.', img: 'svc-small.jpg' },
  { tag: 'Ground', title: 'Site prep & set out', body: 'Excavation, hardfill, compaction and set out, so the slab starts square and on the right level.', img: 'svc-prep.jpg' },
];

export const tc = [
  {
    title: 'TC1: good ground',
    body: 'Future liquefaction damage is unlikely. Standard foundations to the Building Code usually work, with a ground check on site.',
    fit: 'Usually suits a standard raft or waffle pod slab.',
  },
  {
    title: 'TC2: some movement possible',
    body: 'Minor to moderate land damage is possible in a future large quake. Foundations need to be stiffer and better tied together.',
    fit: 'Usually an enhanced raft or engineered waffle pod slab.',
  },
  {
    title: 'TC3: needs an engineer',
    body: 'Moderate to significant land damage is possible. A geotechnical investigation and specific engineering design are required.',
    fit: 'Built to a specific engineered design, such as deep piles, ground improvement or a surface structure.',
  },
];

// Our work gallery: layout class + caption. Photos and video from Edge Foundations' own jobs.
export const work = [
  { img: 'work-night.jpg', cls: 'w8 tall', cap: 'Pour under lights' },
  { img: 'work-pump.jpg', cls: 'tall', cap: 'Boom pump set up' },
  { img: 'work-aerial-3.jpg', cls: 'w6', cap: 'Slabs down, units to follow' },
  { img: 'work-aerial-2.jpg', cls: 'w6', cap: 'Pods and steel across the site' },
  { img: 'work-aerial-1.jpg', cls: 'w3', cap: 'Multi-unit site from above' },
  { video: 'dig.mp4', poster: 'svc-prep.jpg', cls: 'w3', cap: 'Earthworks underway' },
  { img: 'work-raft.jpg', cls: 'w3', cap: 'Pods laid, ready for steel' },
  { img: 'work-pods.jpg', cls: 'w3', cap: 'Rows of pods from the drone' },
];

export const mediaUrl = M;
