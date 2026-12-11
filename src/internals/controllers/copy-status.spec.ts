import { defineCE, expect, fixture, unsafeStatic } from '@open-wc/testing';
import { html, LitElement } from 'lit';
import { html as staticHtml } from 'lit/static-html.js';
import {
  type SinonFakeTimers,
  type SinonStub,
  stub,
  useFakeTimers,
} from 'sinon';
import {
  ANNOUNCE_DELAY,
  addCopyStatus,
  type CopyStatus,
  RESET_DELAY,
} from './copy-status.js';

class CopyResultTest extends LitElement {
  public readonly statusChanges: CopyStatus[] = [];

  public readonly result = addCopyStatus(this, {
    onStatusChange: (status) => this.statusChanges.push(status),
  });

  protected override render() {
    return html`${this.result.status} ${this.result.announcement ?? ''}`;
  }
}

const tag = unsafeStatic(defineCE(CopyResultTest));

describe('Copy status controller', () => {
  let element: CopyResultTest;
  let writeText: SinonStub;
  let clock: SinonFakeTimers;

  /** The rendered status and announcement. */
  async function shown(): Promise<string> {
    await element.updateComplete;
    return element.renderRoot.textContent!.trim();
  }

  beforeEach(async () => {
    element = await fixture<CopyResultTest>(staticHtml`<${tag}></${tag}>`);
    writeText = stub(navigator.clipboard, 'writeText').resolves();
    clock = useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  });

  afterEach(() => {
    clock.restore();
    writeText.restore();
  });

  it('shows the result for one second and announces it after a gap', async () => {
    expect(await element.result.copy('Text')).to.equal('success');
    expect(writeText).calledOnceWith('Text');
    expect(await shown()).to.equal('success');

    clock.tick(ANNOUNCE_DELAY);
    expect(await shown()).to.equal('success success');

    clock.tick(RESET_DELAY - ANNOUNCE_DELAY - 1);
    expect(await shown()).to.equal('success success');

    clock.tick(1);
    expect(await shown()).to.equal('copy');
    expect(element.statusChanges).to.eql(['success', 'copy']);
  });

  it('fails without a write for `null` and for a refused write', async () => {
    expect(await element.result.copy(null)).to.equal('error');
    expect(writeText).not.called;

    writeText.rejects(new DOMException('Denied', 'NotAllowedError'));

    expect(await element.result.copy('Text')).to.equal('error');
    expect(element.statusChanges).to.eql(['error', 'error']);
  });

  it('announces an equal result again after a new gap', async () => {
    await element.result.copy('Text');
    clock.tick(ANNOUNCE_DELAY);
    expect(await shown()).to.equal('success success');

    await element.result.copy('Text');
    expect(await shown()).to.equal('success');

    clock.tick(ANNOUNCE_DELAY);
    expect(await shown()).to.equal('success success');
  });

  it('shows only the result of the latest copy action', async () => {
    const first = Promise.withResolvers<void>();
    writeText.onFirstCall().returns(first.promise);

    const firstCopy = element.result.copy('First');
    expect(await element.result.copy('Second')).to.equal('success');

    first.reject(new DOMException('Denied', 'NotAllowedError'));

    expect(await firstCopy).to.equal('error');
    expect(element.result.status).to.equal('success');
  });

  it('resets on disconnect and shows a result that ends after a move', async () => {
    await element.result.copy('Text');
    const parent = element.parentElement!;

    element.remove();
    expect(element.result.status).to.equal('copy');
    expect(clock.countTimers()).to.equal(0);

    const pending = Promise.withResolvers<void>();
    writeText.returns(pending.promise);
    const moved = element.result.copy('Text');

    element.remove();
    parent.append(element);
    pending.resolve();
    await moved;

    expect(element.result.status).to.equal('success');
  });

  it('shows nothing for a copy action that ends while the host is removed', async () => {
    const pending = Promise.withResolvers<void>();
    writeText.returns(pending.promise);
    const copy = element.result.copy('Text');

    element.remove();
    pending.resolve();

    expect(await copy).to.equal('success');
    expect(element.result.status).to.equal('copy');
    expect(clock.countTimers()).to.equal(0);
  });
});
