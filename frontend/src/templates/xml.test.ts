import { describe, expect, it } from 'vitest'
import { templateTree, type TemplateTree } from '@/templates/schema'
import { treeToXml, xmlToTree } from '@/templates/xml'

const tree: TemplateTree = {
  nodes: [
    {
      id: '11111111-1111-4111-8111-111111111111',
      type: 'category',
      label: 'Contrôle "A" & <B>',
      required: false,
      help: 'Ligne 1\nLigne 2',
      annex_ref: { annex_id: '22222222-2222-4222-8222-222222222222' },
      children: [
        { id: '33333333-3333-4333-8333-333333333333', type: 'reference', label: 'Référence', required: true, help: null, annex_ref: null },
        {
          id: '44444444-4444-4444-8444-444444444444',
          type: 'radio_group',
          label: 'Résultat',
          required: true,
          help: null,
          annex_ref: null,
          options: [
            { id: '55555555-5555-4555-8555-555555555555', label: 'Conforme', children: [] },
            {
              id: '66666666-6666-4666-8666-666666666666',
              label: 'Non conforme',
              children: [
                { id: '77777777-7777-4777-8777-777777777777', type: 'text', label: 'Motif', required: false, help: null, annex_ref: null, multiline: true, max_length: 500 },
              ],
            },
          ],
        },
      ],
    },
  ],
}

describe('template XML', () => {
  it('round-trips a tree', () => {
    expect(xmlToTree(treeToXml('Nom', tree))).toEqual(tree)
  })

  it('generates missing ids and applies defaults', () => {
    const parsed = xmlToTree(`<template name="x">
      <checkbox_group label="EPI"><help> Portés </help><option label="Gants"><date label="Le"/></option></checkbox_group>
      <text label="Note"/>
    </template>`)
    expect(templateTree.safeParse(parsed).success).toBe(true)
    const [group, text] = parsed.nodes
    expect(group).toMatchObject({ type: 'checkbox_group', required: false, help: 'Portés', options: [{ label: 'Gants', children: [{ type: 'date' }] }] })
    expect(text).toMatchObject({ type: 'text', multiline: false, max_length: null })
  })

  it.each([
    ['<template><textfield label="x"/></template>', 'élément inconnu'],
    ['<template><date label="x" obligatoire="true"/></template>', 'attribut « obligatoire » inconnu'],
    ['<template><date label="x" required="oui"/></template>', 'true ou false'],
    ['<template><radio_group label="x"><date label="y"/></radio_group></template>', 'que des <option>'],
    ['<template><text label="x" max_length="dix"/></template>', 'nombre entier'],
    ['<template><date label="x"><date label="y"/></date></template>', 'ne contient que <help>'],
    ['<form/>', 'racine'],
    ['<template><date label="a & b"/></template>', 'illisible'],
  ])('rejects %s', (xml, message) => {
    expect(() => xmlToTree(xml)).toThrow(message)
  })
})
