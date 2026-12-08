import { isGroup, type NodeType, type TemplateNode, type TemplateOption, type TemplateTree } from '@/templates/schema'

// Template tree <-> XML file, so a template can be written or edited outside the app (e.g. by an AI).
// Format: docs/user/templates-xml.md. Import only checks the XML shape; the editor's zod schema
// (and the server on publish) validate the content.

const TYPES: NodeType[] = ['category', 'checkbox_group', 'radio_group', 'date', 'author', 'reference', 'text']

const escape = (value: string) =>
  value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/\n/g, '&#10;')

function nodeXml(node: TemplateNode, indent: string): string {
  const attrs = [`id="${node.id}"`, `label="${escape(node.label)}"`]
  if (node.required) attrs.push('required="true"')
  if (node.annex_ref) attrs.push(`annex="${node.annex_ref.annex_id}"`)
  if (node.type === 'text' && node.multiline) attrs.push('multiline="true"')
  if (node.type === 'text' && node.max_length) attrs.push(`max_length="${node.max_length}"`)
  const inner = indent + '  '
  const body: string[] = []
  if (node.help) body.push(`${inner}<help>${escape(node.help)}</help>`)
  if (node.type === 'category') body.push(...node.children.map((child) => nodeXml(child, inner)))
  if (isGroup(node)) body.push(...node.options.map((option) => optionXml(option, inner)))
  const open = `${indent}<${node.type} ${attrs.join(' ')}`
  return body.length ? `${open}>\n${body.join('\n')}\n${indent}</${node.type}>` : `${open}/>`
}

function optionXml(option: TemplateOption, indent: string): string {
  const open = `${indent}<option id="${option.id}" label="${escape(option.label)}"`
  if (!option.children.length) return `${open}/>`
  return `${open}>\n${option.children.map((child) => nodeXml(child, indent + '  ')).join('\n')}\n${indent}</option>`
}

export function treeToXml(name: string, tree: TemplateTree): string {
  const nodes = tree.nodes.map((node) => nodeXml(node, '  ')).join('\n')
  return `<?xml version="1.0" encoding="UTF-8"?>\n<template name="${escape(name)}">\n${nodes}${nodes && '\n'}</template>\n`
}

const fail = (element: Element, message: string): never => {
  throw new Error(`<${element.tagName}${element.getAttribute('label') ? ` label="${element.getAttribute('label')}"` : ''}> : ${message}`)
}

function checkAttributes(element: Element, allowed: string[]) {
  for (const attr of element.getAttributeNames())
    if (!allowed.includes(attr)) fail(element, `attribut « ${attr} » inconnu (attendus : ${allowed.join(', ')}).`)
}

function bool(element: Element, name: string): boolean {
  const value = element.getAttribute(name)
  if (value === null || value === 'false') return false
  if (value === 'true') return true
  return fail(element, `« ${name} » vaut true ou false.`)
}

function readNode(element: Element): TemplateNode {
  const type = element.tagName as NodeType
  if (!TYPES.includes(type)) fail(element, `élément inconnu (attendus : ${TYPES.join(', ')}).`)
  checkAttributes(element, ['id', 'label', 'required', 'annex', ...(type === 'text' ? ['multiline', 'max_length'] : [])])
  const children = Array.from(element.children)
  const helps = children.filter((child) => child.tagName === 'help')
  if (helps.length > 1) fail(element, 'un seul <help> par champ.')
  const annex = element.getAttribute('annex')
  const base = {
    id: element.getAttribute('id') ?? crypto.randomUUID(),
    label: element.getAttribute('label') ?? '',
    required: bool(element, 'required'),
    help: helps[0]?.textContent?.trim() || null,
    annex_ref: annex ? { annex_id: annex } : null,
  }
  const rest = children.filter((child) => child.tagName !== 'help')
  if (type === 'category') return { ...base, type, children: rest.map(readNode) }
  if (type === 'checkbox_group' || type === 'radio_group') return { ...base, type, options: rest.map(readOption) }
  if (rest.length) fail(element, `un champ « ${type} » ne contient que <help>.`)
  if (type === 'text') {
    const max = element.getAttribute('max_length')
    if (max !== null && !/^\d+$/.test(max)) fail(element, '« max_length » est un nombre entier.')
    return { ...base, type, multiline: bool(element, 'multiline'), max_length: max === null ? null : Number(max) }
  }
  return { ...base, type }
}

function readOption(element: Element): TemplateOption {
  if (element.tagName !== 'option') fail(element, 'une liste ne contient que des <option> (et un <help>).')
  checkAttributes(element, ['id', 'label'])
  return {
    id: element.getAttribute('id') ?? crypto.randomUUID(),
    label: element.getAttribute('label') ?? '',
    children: Array.from(element.children).map(readNode),
  }
}

/** Parses an exported (or hand/AI-written) file; throws an Error with a French message on a malformed one. */
export function xmlToTree(text: string): TemplateTree {
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.querySelector('parsererror')) throw new Error('Fichier XML illisible (balise non fermée, caractère « & » ou « < » non échappé…).')
  const root = doc.documentElement
  if (root.tagName !== 'template') throw new Error('La racine du fichier doit être <template>.')
  checkAttributes(root, ['name'])
  return { nodes: Array.from(root.children).map(readNode) }
}
