// what somebody chose at the slot, packed so it fits in a link.
// stripe hands it back with the payment and only allows letters, digits, - and _
export function packed({ how = 'home', name = 'misc.', by = '', on = '' }) {
  const bytes = new TextEncoder().encode([how, name, by, on].join('|'));
  return btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function unpacked(s) {
  try {
    const raw = atob(s.replace(/-/g, '+').replace(/_/g, '/'));
    const [how, name, by, on] = new TextDecoder().decode(Uint8Array.from(raw, (c) => c.charCodeAt(0))).split('|');
    return name ? { how: how === 'free' ? 'free' : 'home', name, by: by || '', on: on || '' } : null;
  } catch { return null; }
}

export function payLink(door, plan) {
  const link = new URL(door.pay);
  link.searchParams.set('client_reference_id', packed(plan));
  return link.href;
}

export const clean = (s, max) => s.replace(/[|\u0000-\u001f]/g, '').trim().slice(0, max);
