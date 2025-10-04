import Swal from 'sweetalert2';

export const showAlert = (message, icon, focus = '') => {
  Swal.fire({
    text: message,
    icon: icon,
    confirmButtonText: 'Aceptar'
  }).then(() => {
    if (focus !== '') document.getElementById(focus)?.focus();
  });
};