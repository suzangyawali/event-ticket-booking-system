class EventService {
  constructor(options = {}) {
    if (typeof options === "function") {
      this.clock = options;
      this.events = [];
      this.repository = null;
      return;
    }

    this.clock = options.clock || options.now || (() => new Date());
    this.events = options.events || [];
    this.repository = options.repository || options.eventRepository || null;
  }

  async listUpcoming(events) {
    let source = events;

    if (!source) {
      if (this.repository) {
        if (typeof this.repository.listUpcoming === "function") {
          source = await this.repository.listUpcoming();
        } else if (typeof this.repository.findAll === "function") {
          source = await this.repository.findAll();
        } else if (typeof this.repository.list === "function") {
          source = await this.repository.list();
        } else {
          source = [];
        }
      } else {
        source = this.events;
      }
    }

    if (source && !Array.isArray(source) && Array.isArray(source.events)) {
      source = source.events;
    }

    const clockValue = typeof this.clock === "function" ? this.clock() : this.clock;
    const now = new Date(clockValue).getTime();

    return (Array.isArray(source) ? source : [])
      .filter((event) => {
        const value = event.startsAt ?? event.startAt ?? event.date;
        const start = new Date(value).getTime();
        return Number.isFinite(start) && start >= now;
      })
      .sort((a, b) => {
        const aValue = new Date(a.startsAt ?? a.startAt ?? a.date).getTime();
        const bValue = new Date(b.startsAt ?? b.startAt ?? b.date).getTime();
        return aValue - bValue;
      });
  }
}

module.exports = { EventService };
