// Runs beside the page, in a worker. It gets the name of a pattern, paints it
// (paint.jsx) and sends the finished numbers back. See paintAhead.jsx.

import paint from './paint.jsx'

self.onmessage = ({ data: [name, details] }) => self.postMessage(paint(name, details))
