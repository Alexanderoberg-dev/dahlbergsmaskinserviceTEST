// Gemensamma inställningar för sidorna i den här mappen (redigeras i Pages CMS under "Sidor").
// om-oss.md → /om-oss/
export default {
  layout: "layouts/sida.njk",
  permalink: (data) => `/${data.page.fileSlug}/`,
};
