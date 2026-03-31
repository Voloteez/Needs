export interface TemplateColorScheme {
  primary: string
  accent: string
  wifiFrom: string
  wifiTo: string
  heroBg: string
  quickInfoBg: string
  sectionBg: string
}

export interface TemplateSectionDef {
  type: string
  enabled: boolean
}

export interface GuideTemplateDefinition {
  id: string
  name: string
  description: string
  sections: TemplateSectionDef[]
  colorScheme: TemplateColorScheme
}
