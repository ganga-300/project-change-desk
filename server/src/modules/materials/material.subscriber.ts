import type { EventBus } from '../../lib/eventBus';
import type { MaterialService } from './material.service';

/** Observer: an approved change marks the brochures, decks and pages that state it as outdated. */
export function registerMaterialSubscriber(bus: EventBus, service: MaterialService) {
  bus.on('change.approved', (e) => service.flagOutdated(e));
}
