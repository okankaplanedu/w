// KAPALI SÖZLÜK: çekirdeğin bildiği her şey burada. Dışarıdaki her şey reddedilir.
export const TYPES = ['int', 'string', 'bool'];
export const NATIVE_TYPES = ['int', 'double'];
export const WIDGETS = {
  text:   { req: ['value'], opt: [] },
  button: { req: ['id', 'label'], opt: [] },
  field:  { req: ['id', 'var'], opt: ['label'] },
  slider: { req: ['id', 'var', 'min', 'max'], opt: [] },
  image:  { req: ['asset'], opt: [] }
};
export const CORE_EVENTS = {
  'app.start':     {},
  'button.tap':    { target: 'widget', widget: 'button' },
  'field.change':  { target: 'widget', widget: 'field' },
  'slider.change': { target: 'widget', widget: 'slider' }
};
export const CORE_ACTIONS = {
  'var.set':  { params: { var: 'var', value: 'expr' } },
  'var.add':  { params: { var: 'var', value: 'expr' } },
  'nav.go':   { params: { screen: 'screen' } },
  'ui.toast': { params: { text: 'string' } }
};
export const OPS = { eq: 2, neq: 2, lt: 2, lte: 2, gt: 2, gte: 2, and: 2, or: 2, not: 1 };
