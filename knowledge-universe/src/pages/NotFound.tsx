import { Link } from 'react-router-dom'
export default ({ what = 'page' }: { what?: string }) => <div className="grid h-full place-items-center p-8 text-center"><div><h1 className="text-3xl">This {what} is not on the map</h1><p className="mt-2 text-muted">The link may be old or mistyped.</p><Link to="/" className="btn btn-main mt-5">Back to the universe</Link></div></div>
