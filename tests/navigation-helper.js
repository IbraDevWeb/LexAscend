import { spaceForView, MORE_SPACES } from '../src/config/spaces.js';

// Exercise the same entry points that learners use instead of relying on the
// old flat sidebar. Routes and module-level tests remain unchanged.
export async function goModule(page,view){
  const space=spaceForView(view);
  if(await page.locator('#lex-sidebar').isVisible()){
    await page.locator('#lex-sidebar-nav [data-space="'+space.id+'"]').click();
  }else if(MORE_SPACES.includes(space)){
    if(!await page.locator('#mob-drawer').isVisible())await page.locator('#btn-mob-more').click();
    await page.locator('#lex-more-spaces [data-space="'+space.id+'"]').click();
  }else{
    if(await page.locator('#mob-drawer').isVisible())await page.locator('#btn-mob-close').click();
    await page.locator('#mob-nav [data-space="'+space.id+'"]').click();
  }
  if(space.modules[0].view!==view)await page.locator('#lex-space-nav [data-view="'+view+'"]').click();
}
