// Parte del discorso di ogni parola dei modi di dire, nel suo contesto: nel gioco dà il colore all'etichetta della parola.
// Un gruppo di lettere per modo di dire, nello stesso ordine di modi.js (una riga = 10 modi di dire).
// v verbo, n nome, a aggettivo, b avverbio, p preposizione (anche articolata), t articolo, o pronome, x congiunzione.
// Parole unite da apostrofo ("l'ora", "nell'armadio") prendono il colore del nome o dell'aggettivo.
(function (root) {
  const TAG = `
bvn v vtn v vnpo pnpn vnp vtn bb van
v v va vpo bvb van v v v vpv
ptnn ab tnanpn pa ptno an vtna vtn vpn va
vbpn vpan vtna vtn vtn vpatn vtnpn vtnn vtn vpna
vpn npn vtn bvnpn vpnxpn pna vpnpn vn vpn vn
vpn vtn vpn vtnpn vtnptn vtna vtna vtnbn vpn vtna
vpn vtnpn vpnn vtna vtna vtn pan vpa vtn vpn
vtn vtn vpa vtnpn vpn vn vpn vpn vtn vtnpn
vpn vpn vpan vpn vtn vpnxtn vpnpn tnovvtn vpn bvn
vpan vb vpn vn vtnpn vptn vtnpn vanptn vn va
pnxn bvn vpn vn vna vtn vtn vtn vpn vtna
vn vb vtn vtn vtn vtnb vpn vnxn vn vpnpo
vptn vtan vtnptn vtn vn vtnn vtnpnpn vnpn vnpn vtn
vtn vb vpna vn vb vtn vtn vb vtnb vtnptn
vaxtn vnpn vtnpn vtn vaxtn bvnptan ovn pn tnpn vnpn
vtna vtn van vb vn vptnpn vtn pn pnxn vn
pan vtnpn vtnpn vtn vtnpn vaxtn pnpn vnpn axtn vtnpn
vxtn bvn vtn vtn vpn tna van vtn pan pnpn
tnp pn pnxpn pbbv pa pn ptn bn pnpn pnxn
vtnpn vtnbapn vb vnxn vnpan vn vpn vtnpn vna vtnn
`.trim().split(/\s+/);
  const CAT = { v: ['verbo', '#e2334b'], n: ['nome', '#338bea'], a: ['aggettivo', '#8dc63f'], b: ['avverbio', '#8a4fc7'],
    p: ['preposizione', '#ee7a3a'], t: ['articolo', '#9aa3b2'], o: ['pronome, congiunzione', '#7b3a2c'] };
  const gruppo = k => k === 'x' ? 'o' : k;
  const colore = k => k ? CAT[gruppo(k)][1] : ''; // il colore dell'etichetta ('' = cubetto vuoto)
  // La legenda: solo le categorie di tags (senza tags: tutte).
  function legenda(tags) {
    const presenti = tags && new Set(tags.map(gruppo));
    return Object.keys(CAT).filter(k => !presenti || presenti.has(k))
      .map(k => `<span><i style="background:${CAT[k][1]}"></i>${CAT[k][0]}</span>`).join('');
  }
  const api = { TAG, CAT, colore, legenda };
  if (typeof module !== 'undefined') module.exports = api; else root.GRAM = api;
})(typeof window !== 'undefined' ? window : globalThis);
