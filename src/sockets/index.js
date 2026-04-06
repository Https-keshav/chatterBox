import messageEvents from './messageEvents.js';
import presenceEvents from './presenceEvents.js';
import typingEvents from './typingEvents.js';

export default (io, socket) => {
  messageEvents(io, socket);
  presenceEvents(io, socket);
  typingEvents(io, socket);
};