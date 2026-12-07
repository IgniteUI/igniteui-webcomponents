import { type Context, ContextProvider, type ContextType } from '@lit/context';
import type { ReactiveController, ReactiveControllerHost } from 'lit';

type ProviderHost = ReactiveControllerHost & HTMLElement;

type ContextProviderControllerOptions<
  C extends Context<unknown, unknown>,
  H extends ProviderHost,
> = {
  context: C;
  /** Computes the published context value. */
  value: () => ContextType<C>;
  /** The host properties that republish the context when they change. */
  watch?: readonly (keyof H)[];
};

/**
 * Gives a context from the host, and keeps the subscribers current.
 *
 * @remarks
 * Every publish notifies the subscribers, also when the value keeps its
 * identity, so a host that shares one mutable context object still
 * propagates its changes.
 *
 * Add it while the host is constructed, from a field or the constructor. On a
 * host that is already connected, `hostConnected()` would run before the
 * provider exists.
 *
 * @example
 * ```typescript
 * private readonly _provider = addContextProvider(this, {
 *   context: themeContext,
 *   watch: ['theme', 'variant'],
 *   value: () => ({ theme: this.theme, variant: this.variant }),
 * });
 * ```
 */
class ContextProviderController<
  C extends Context<unknown, unknown>,
  H extends ProviderHost,
> implements ReactiveController {
  private readonly _host: H;
  private readonly _options: ContextProviderControllerOptions<C, H>;
  private readonly _provider: ContextProvider<C, H>;
  private readonly _snapshot = new Map<keyof H, unknown>();

  constructor(host: H, options: ContextProviderControllerOptions<C, H>) {
    this._host = host;
    this._options = options;

    // Added before the provider, so `publish()` runs before the provider
    // announces itself, and a consumer that waits for it gets the value in
    // its first callback.
    host.addController(this);
    this._provider = new ContextProvider(host, { context: options.context });
  }

  /** @internal */
  public hostConnected(): void {
    this.publish();
  }

  /** @internal */
  public hostUpdate(): void {
    const watched = this._options.watch;

    if (watched?.some((key) => this._host[key] !== this._snapshot.get(key))) {
      this.publish();
    }
  }

  public publish(): void {
    for (const key of this._options.watch ?? []) {
      this._snapshot.set(key, this._host[key]);
    }

    this._provider.setValue(this._options.value.call(this._host), true);
  }
}

/** Creates and adds a {@link ContextProviderController} to the given host. */
export function addContextProvider<
  C extends Context<unknown, unknown>,
  H extends ProviderHost,
>(
  host: H,
  options: ContextProviderControllerOptions<C, H>
): ContextProviderController<C, H> {
  return new ContextProviderController(host, options);
}

export type { ContextProviderController, ContextProviderControllerOptions };
