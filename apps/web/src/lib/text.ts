const isAbbreviation = (words: string) => /^\p{Lu}[\p{Lu}\d]/u.test(words)

export const insideSentence = (words: string) =>
  isAbbreviation(words)
    ? words
    : words.charAt(0).toLocaleLowerCase("vi") + words.slice(1)
