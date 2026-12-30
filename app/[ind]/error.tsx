'use client'
export default function Broken({ reset }: { reset: () => void }) { return <div className="panel empty"><h1>This page did not load</h1><p>Nothing you saved is lost.</p><p><button className="go" onClick={reset}>Try again</button></p></div> }
