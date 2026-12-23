const jadeCatalog = {
  "fr": {
    "modules": "Modules installés",
    "tools": "Raccourcis du tableau de bord",
    "names": {
      "home": "Tableau de bord",
      "tasks": "Mes tâches",
      "sales": "Ventes",
      "network": "Mon réseau",
      "calendar": "Horaire",
      "ads": "Créateur de publicités",
      "posts": "Gestionnaire de publications multiréseaux",
      "groups": "Groupes Facebook",
      "tags": "Tags",
      "messages": "Messages",
      "invites": "Invitations",
      "comments": "Commentaires",
      "help": "Entraide",
      "links": "Liens UTM et QR",
      "products": "Mes produits",
      "plans": "Plans de rémunération"
    },
    "sections": [
      [
        "Espace personnel",
        [
          "home",
          "tasks",
          "calendar"
        ]
      ],
      [
        "Marketing",
        [
          "ads",
          "posts",
          "groups",
          "tags",
          "links"
        ]
      ],
      [
        "Communauté",
        [
          "messages",
          "invites",
          "comments",
          "help"
        ]
      ],
      [
        "Vente et affiliation",
        [
          "products",
          "sales",
          "network",
          "plans"
        ]
      ]
    ]
  },
  "en": {
    "modules": "Installed modules",
    "tools": "Dashboard shortcuts",
    "names": {
      "home": "Dashboard",
      "tasks": "My tasks",
      "sales": "Sales",
      "network": "My network",
      "calendar": "Schedule",
      "ads": "Ad creator",
      "posts": "Multi-platform post manager",
      "groups": "Facebook groups",
      "tags": "Tags",
      "messages": "Messages",
      "invites": "Invitations",
      "comments": "Comments",
      "help": "Peer support",
      "links": "UTM links & QR",
      "products": "My products",
      "plans": "Commission plans"
    },
    "sections": [
      [
        "Workspace",
        [
          "home",
          "tasks",
          "calendar"
        ]
      ],
      [
        "Marketing",
        [
          "ads",
          "posts",
          "groups",
          "tags",
          "links"
        ]
      ],
      [
        "Community",
        [
          "messages",
          "invites",
          "comments",
          "help"
        ]
      ],
      [
        "Sales & affiliates",
        [
          "products",
          "sales",
          "network",
          "plans"
        ]
      ]
    ]
  },
  "es": {
    "modules": "Módulos instalados",
    "tools": "Accesos directos al panel",
    "names": {
      "home": "Panel de control",
      "tasks": "Mis tareas",
      "sales": "Ventas",
      "network": "Mi red",
      "calendar": "Horario",
      "ads": "Creador de anuncios",
      "posts": "Gestor de publicaciones en múltiples redes",
      "groups": "Grupos de Facebook",
      "tags": "Etiquetas",
      "messages": "Mensajes",
      "invites": "Invitaciones",
      "comments": "Comentarios",
      "help": "Ayuda mutua",
      "links": "Enlaces UTM y QR",
      "products": "Mis productos",
      "plans": "Planes de comisiones"
    },
    "sections": [
      [
        "Mi espacio",
        [
          "home",
          "tasks",
          "calendar"
        ]
      ],
      [
        "Marketing",
        [
          "ads",
          "posts",
          "groups",
          "tags",
          "links"
        ]
      ],
      [
        "Comunidad",
        [
          "messages",
          "invites",
          "comments",
          "help"
        ]
      ],
      [
        "Ventas y afiliación",
        [
          "products",
          "sales",
          "network",
          "plans"
        ]
      ]
    ]
  }
}
const jadeIcons = {
  "home": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z\"/></svg>",
  "tasks": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M9 6h12M9 12h12M9 18h12M2 5l2 2 3-4M2 12l2 2 3-4M3 18h2\"/></svg>",
  "sales": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M3 4v16h18M6 14l5-5 4 3 6-7m-5 0h5v5\"/></svg>",
  "network": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M9 3h6v5H9zM2 16h7v5H2zM15 16h7v5h-7zM12 8v4m-7 4v-4h14v4\"/></svg>",
  "calendar": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2zM3 10h18M8 3v4M16 3v4M8 15h1m4 0h2\"/></svg>",
  "ads": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M3 9h5l12-5v15L8 14H3zM8 9v5l2 6H6l-2-6M22 10v3\"/></svg>",
  "posts": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M4 15L17 2l5 5L9 20l-6 1zM14 5l5 5M4 15l5 5\"/></svg>",
  "groups": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M10 12a4 4 0 1 0-.1 0M3 20a7 6 0 0 1 14 0M16 4q6 4 0 8M18 15q4 1 4 5\"/></svg>",
  "tags": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M3 3h10l9 9-10 10-9-9zM8 8h.2\"/></svg>",
  "messages": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M2 5h20v14H2zM2 6l10 7 10-7\"/></svg>",
  "invites": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M12 20a5 5 0 0 0-10 0M7 12a4 4 0 1 0-.1 0M18 8v8m-4-4h8\"/></svg>",
  "comments": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M5 4h14q2 0 2 2v10q0 2-2 2H9l-6 4V6q0-2 2-2M8 9h8M8 13h5\"/></svg>",
  "help": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M12 21 3 12C-3 4 7 0 12 7 17 0 27 4 21 12Z\"/></svg>",
  "links": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M10 8l3-3a4.5 4.5 0 0 1 7 6l-4 4a5 5 0 0 1-6-1M14 16l-3 3a4.5 4.5 0 0 1-7-6l4-4a5 5 0 0 1 6 1\"/></svg>",
  "products": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 4.5l10 5\"/></svg>",
  "plans": "<svg aria-hidden=\"true\" viewBox=\"0 0 24 24\"><path d=\"M5 5h14v16H5zM8 9h8m-8 4h1m3 0h1m3 0h.1M8 17h1m3 0h1m3 0h.1\"/></svg>"
}
