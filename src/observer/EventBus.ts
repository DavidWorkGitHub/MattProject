// PUBLISH / SUBSCRIBE (a variation of the Observer pattern): an event bus with named topics.
//
// The classic Observer (Subject / Observer) says only "I changed" - every observer is told about every change,
// and has to work out for itself what happened. With an event bus, publishers say WHAT happened, on a named
// topic ("stateChanged", "creatureAte", ...), with the details (the "payload"); subscribers listen only to
// the topics they care about. Publishers and subscribers don't know about each other - only about the bus.
//
// The topics, and the payload each one carries, are a type parameter, so TypeScript checks that every
// publish() sends the right payload and every handler expects it.

export class EventBus<Events extends Record<string, unknown>> {
  private readonly handlers = new Map<keyof Events, ((payload: never) => void)[]>();

  /** Calls `handler` every time something is published on `topic`. Returns a function that unsubscribes. */
  public subscribe<K extends keyof Events>(topic: K, handler: (payload: Events[K]) => void): () => void {
    const list = this.handlers.get(topic) ?? [];
    list.push(handler);
    this.handlers.set(topic, list);
    return () => {
      const index = list.indexOf(handler);
      if (index !== -1) list.splice(index, 1);
    };
  }

  /** Sends the payload to every handler subscribed to `topic` (none at all is fine). */
  public publish<K extends keyof Events>(topic: K, payload: Events[K]): void {
    const list = this.handlers.get(topic) ?? [];
    for (const handler of [...list]) {
      (handler as (payload: Events[K]) => void)(payload);
    }
  }
}
