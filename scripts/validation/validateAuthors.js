const Ajv = require('ajv');
const chalk = require('chalk');
const { AUTHORS_VALIDATION_SCHEMA } = require('./validationSchema');

/**
 * Shape of `source/authors.json`. Whether the pairs match the books is a
 * matter of `scripts/createAuthorsMap.js` and the tests.
 * @param slugs {Array<string>} - book ids a pair may name.
 * @param authors {Object}
 */
function validateAuthors(slugs, authors) {
	const [[pattern, pairs]] = Object.entries(AUTHORS_VALIDATION_SCHEMA.patternProperties);
	
	const validate = new Ajv().compile({
		...AUTHORS_VALIDATION_SCHEMA,
		patternProperties: {
			[pattern]: { ...pairs, items: { ...pairs.items, propertyNames: { enum: slugs } } }
		}
	});
	
	if (!validate(authors)) {
		console.error(chalk.bgRedBright.bold('Validation error: Wrong slug, book or name in the authors.json!'));
		console.error(validate.errors);
		console.error(chalk.bgRedBright('^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^'));
		process.exit(1);
	}
}

/**/
module.exports = { validateAuthors };
