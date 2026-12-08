# Templates au format XML

Un template peut être exporté puis réimporté sous forme de fichier XML. Cela permet de le rédiger
ou de le retoucher hors de l'application, par exemple en le confiant à une IA.

Dans l'éditeur de template, le menu **XML** propose :

- **Exporter la structure** : télécharge `<nom du template>.xml`, avec la structure en cours
  d'édition (y compris les modifications non publiées).
- **Importer un fichier…** : remplace la structure en cours d'édition par celle du fichier. S'il
  y a des modifications non publiées, l'application demande d'abord confirmation. Rien n'est
  publié : vérifiez l'aperçu, corrigez les erreurs signalées, puis **Publier la version N**.

Le nom du template ne change pas à l'import (l'attribut `name` est informatif). Pour un nouveau
template, créez-le d'abord avec son nom, puis importez le fichier dans l'éditeur.

## Exemple

```xml
<?xml version="1.0" encoding="UTF-8"?>
<template name="Contrôle des préparations">
  <category label="Identification">
    <reference label="Référence"/>
    <date label="Date du contrôle" required="true"/>
    <author label="Contrôlé par" required="true"/>
  </category>
  <category label="Contrôle">
    <checkbox_group label="Vérifications effectuées">
      <help>Cochez tout ce qui a été vérifié.</help>
      <option label="Étiquetage"/>
      <option label="Aspect"/>
      <option label="Autre">
        <text label="Précisez" required="true" max_length="200"/>
      </option>
    </checkbox_group>
    <radio_group label="Résultat" required="true">
      <option label="Conforme"/>
      <option label="Non conforme">
        <text label="Description de l'écart" multiline="true" required="true"/>
      </option>
    </radio_group>
  </category>
  <text label="Commentaire" multiline="true"/>
</template>
```

## Règles du format

La racine est `<template>`, avec un attribut facultatif `name`. Elle contient les champs, dans
l'ordre d'affichage.

### Éléments

| Élément | Champ | Contenu autorisé |
|---|---|---|
| `<category>` | **Catégorie** : regroupe des champs sous un titre | `<help>`, puis des champs (les catégories s'imbriquent) |
| `<checkbox_group>` | **Cases à cocher** : plusieurs options possibles | `<help>`, puis au moins une `<option>` |
| `<radio_group>` | **Choix unique** : une option parmi plusieurs | `<help>`, puis au moins une `<option>` |
| `<option>` | une option d'une liste | des champs, affichés seulement quand l'option est cochée ou choisie |
| `<text>` | **Texte** | `<help>` |
| `<date>` | **Date**, préremplie avec la date du jour | `<help>` |
| `<author>` | **Auteur**, prérempli avec le profil actif | `<help>` |
| `<reference>` | **Référence**, numéro unique proposé automatiquement ; **une seule** par template | `<help>` |
| `<help>` | texte d'aide affiché sous le libellé, 2000 caractères au plus | du texte |

### Attributs

| Attribut | Sur | Valeur | Par défaut |
|---|---|---|---|
| `label` | tous les champs et `<option>` | obligatoire, 1 à 200 caractères | — |
| `required` | tous les champs | `true` ou `false` | `false` |
| `multiline` | `<text>` | `true` (plusieurs lignes) ou `false` | `false` |
| `max_length` | `<text>` | nombre entier supérieur à 0 | pas de limite |
| `id` | tous les champs et `<option>` | identifiant UUID | généré à l'import |
| `annex` | tous les champs | identifiant UUID d'une annexe existante | aucune annexe |

- Un élément ou un attribut inconnu, ou une valeur autre que `true`/`false`, fait échouer
  l'import avec un message qui désigne l'élément fautif.
- Les caractères `&`, `<` et `"` s'écrivent `&amp;`, `&lt;` et `&quot;` dans un texte ou un
  attribut.
- **`id`** : l'export écrit l'identifiant de chaque champ et de chaque option. **Conservez-les**
  quand vous modifiez un template existant : les fiches enregistrent leurs réponses sous ces
  identifiants. Pour un champ ou une option ajouté, omettez `id` : il est généré à l'import. Deux
  éléments ne doivent jamais avoir le même `id`.
- **`annex`** : seul l'export peut fournir ces identifiants. Une IA ne doit pas en inventer ;
  liez les annexes dans l'éditeur après l'import.

## Faire rédiger un template par une IA

Donnez à l'IA cette page (ou sa section **Règles du format** et l'exemple), puis votre demande.
Par exemple :

> En suivant le format XML ci-dessus, écris un template de fiche pour la traçabilité des
> retours de médicaments : date, auteur, référence, motif du retour (choix unique : périmé,
> erreur de délivrance, autre avec précision obligatoire), et un commentaire libre. N'ajoute
> aucun attribut `id` ni `annex`. Réponds uniquement avec le fichier XML.

Pour faire modifier un template existant, exportez-le, donnez le fichier à l'IA en lui demandant
de **garder les attributs `id` existants**, puis importez sa réponse. Dans tous les cas, relisez
l'aperçu avant de publier.
