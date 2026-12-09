document.getElementById('openSuperAdmin').addEventListener('click',async()=>{
  const {openAdministrationAccess}=await import('./admin-modal.js');
  openAdministrationAccess();
});
