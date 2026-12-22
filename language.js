function jadeLanguage() {
  const primary = (navigator.language || '').toLowerCase().split('-')[0]
  return primary === 'fr' || primary === 'es' ? primary : 'en'
}
